import { Capacitor } from '@capacitor/core';
import { Toast } from '@capacitor/toast';
import { Preferences } from '@capacitor/preferences';
import { bankSyncAPI, subscriptionAPI } from './api';
import { SmsReceiver } from 'capacitor-sms-receiver';

// Constants for storage keys
const STORAGE_KEYS = {
  SMS_SENDERS: 'finmate_bank_sms_senders',
  LAST_UPDATED: 'finmate_bank_sms_last_updated',
  SMS_LISTENER_ENABLED: 'finmate_sms_listener_enabled'
};

class SmsBroadcastService {
  constructor() {
    this.isNative = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    this.smsPlugin = null;
    this.smsPermissionStatus = null;
    this.bankSenders = [];
    this.isInitialized = false;
    this.isListening = false;
    this.listenerHandle = null;
    this.apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  }

  /**
   * Initialize the SMS broadcast service
   * @returns {Promise<boolean>} Whether initialization was successful
   */
  async initialize() {
    if (!this.isNative) {
      console.log('SMS Broadcast is only available on Android native platform');
      return false;
    }

    try {
      console.log('Initializing SMS broadcast service');
      
      // Get the plugin
      this.smsPlugin = SmsReceiver;
      
      // Load saved bank senders from storage
      await this.loadBankSendersFromStorage();
      
      // Save API configuration immediately if we have a token
      await this.saveApiConfig();
      
      this.isInitialized = true;
      
      // Check if listener was previously enabled and restart if needed
      const { value } = await Preferences.get({ key: STORAGE_KEYS.SMS_LISTENER_ENABLED });
      if (value === 'true') {
        await this.startListening();
      }
      
      // Process any pending SMS messages
      await this.processPendingSms();
      
      console.log('SMS broadcast service initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize SMS broadcast service:', error);
      return false;
    }
  }

  /**
   * Save API configuration to the plugin
   * @returns {Promise<boolean>} Whether the configuration was saved successfully
   */
  async saveApiConfig() {
    if (!this.isNative || !this.smsPlugin) {
      return false;
    }

    try {
      const token = localStorage.getItem('fin_mate_token');
      if (!token) {
        console.log('No token available for API config');
        return false;
      }

      console.log('Saving API config to native plugin');
      await this.smsPlugin.setApiConfig({
        apiBaseUrl: this.apiBaseUrl,
        token: token,
        bankSenders: JSON.stringify(this.bankSenders)
      });
      
      console.log('API config saved to native plugin successfully');
      return true;
    } catch (error) {
      console.error('Failed to save API config to native plugin:', error);
      return false;
    }
  }

  /**
   * Check if SMS permissions are granted
   * @returns {Promise<boolean>} Whether permissions are granted
   */
  async checkSmsPermission() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
      const result = await this.smsPlugin.checkPermissions();
      this.smsPermissionStatus = result.sms === 'granted';
      return this.smsPermissionStatus;
    } catch (error) {
      console.error('Error checking SMS permission:', error);
      return false;
    }
  }

  /**
   * Request SMS permissions
   * @returns {Promise<boolean>} Whether permissions were granted
   */
  async requestSmsPermission() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
      const result = await this.smsPlugin.requestPermissions();
      this.smsPermissionStatus = result.sms === 'granted';
      return this.smsPermissionStatus;
    } catch (error) {
      console.error('Error requesting SMS permission:', error);
      return false;
    }
  }

  /**
   * Load bank senders from storage
   * @returns {Promise<void>}
   */
  async loadBankSendersFromStorage() {
    try {
      const { value: sendersJson } = await Preferences.get({ key: STORAGE_KEYS.SMS_SENDERS });
      if (sendersJson) {
        this.bankSenders = JSON.parse(sendersJson);
        console.log(`Loaded ${this.bankSenders.length} bank senders from storage`);
      }
    } catch (error) {
      console.error('Error loading bank senders from storage:', error);
    }
  }

  /**
   * Save bank senders to storage
   * @param {Array} senders - Bank SMS senders
   * @returns {Promise<void>}
   */
  async saveBankSendersToStorage(senders) {
    try {
      await Preferences.set({
        key: STORAGE_KEYS.SMS_SENDERS,
        value: JSON.stringify(senders)
      });
      
      await Preferences.set({
        key: STORAGE_KEYS.LAST_UPDATED,
        value: new Date().toISOString()
      });
      
      this.bankSenders = senders;
      
      console.log(`Saved ${senders.length} bank senders to storage`);
      
      // Also save to native plugin for background processing
      await this.saveApiConfig();
    } catch (error) {
      console.error('Error saving bank senders to storage:', error);
    }
  }

  /**
   * Refresh bank senders from API
   * @returns {Promise<boolean>} Whether refresh was successful
   */
  async refreshBankSenders() {
    try {
      const response = await bankSyncAPI.getUserBankSenders();
      
      if (response && response.senders) {
        await this.saveBankSendersToStorage(response.senders);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error refreshing bank senders:', error);
      return false;
    }
  }

  /**
   * Normalize a phone number or sender ID by removing special characters and converting to lowercase
   * @param {string} phoneNumber - Phone number or sender ID to normalize
   * @returns {string} Normalized phone number or sender ID
   */
  normalizePhoneNumber(phoneNumber) {
    if (!phoneNumber) return '';
    
    // Convert to string (in case it's a number) and lowercase for case-insensitive comparison
    let normalized = String(phoneNumber).toLowerCase();
    
    // Remove +, spaces, dashes, and other special characters
    normalized = normalized.replace(/[+\s\-()]/g, '');
    
    // If it's a numeric phone number and starts with a country code (assuming Bangladesh 880 or similar), remove it
    // This handles numbers like +8801729020181 -> 01729020181
    if (/^\d+$/.test(normalized) && normalized.length > 10) {
      const countryCodeLength = normalized.length - 10;
      if (countryCodeLength > 0 && countryCodeLength <= 3) {
        normalized = normalized.substring(countryCodeLength);
      }
    }
    
    return normalized;
  }

  /**
   * Start listening for SMS broadcasts
   * @returns {Promise<boolean>} Whether listening was started successfully
   */
  async startListening() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
      // Require active Fin-Mate Pro subscription for automatic Bank SMS listening
      try {
        const sub = await subscriptionAPI.getStatus();
        if (!sub?.isSubscribed) {
          await Toast.show({
            text: 'Fin-Mate Pro subscription (BDT 1.39/day) is required for Bank Synchronization',
            duration: 'long'
          });
          return false;
        }
      } catch (subErr) {
        console.error('Failed to verify subscription before starting SMS listener:', subErr);
        return false;
      }

      // Check permission first
      let hasPermission = await this.checkSmsPermission();
      
      if (!hasPermission) {
        hasPermission = await this.requestSmsPermission();
      }
      
      if (!hasPermission) {
        await Toast.show({
          text: 'SMS permission is required to automatically process bank transactions',
          duration: 'long'
        });
        return false;
      }

      // If no bank senders are loaded, try to refresh from API
      if (this.bankSenders.length === 0) {
        const refreshed = await this.refreshBankSenders();
        if (!refreshed || this.bankSenders.length === 0) {
          await Toast.show({
            text: 'No bank senders found. Please add a bank account first.',
            duration: 'short'
          });
          return false;
        }
      }

      // Add listener for SMS broadcasts
      this.listenerHandle = this.smsPlugin.addListener('smsReceived', (data) => {
        this.handleSmsReceived(data);
      });
      
      // Save listener state
      await Preferences.set({
        key: STORAGE_KEYS.SMS_LISTENER_ENABLED,
        value: 'true'
      });
      
      // Save API config to native plugin for background processing
      await this.saveApiConfig();
      
      this.isListening = true;
      return true;
    } catch (error) {
      console.error('Error starting SMS listener:', error);
      return false;
    }
  }

  /**
   * Handle received SMS
   * @param {Object} data - SMS data from the plugin
   */
  async handleSmsReceived(data) {
    try {
      console.log('SMS received:', data);
      
      // Skip processing in foreground to prevent duplicate transactions
      // The background SmsProcessingService will handle this SMS
      console.log('Skipping foreground SMS processing to prevent duplicates. Background service will handle this.');
      return;
      
      // The code below will no longer execute in the foreground
      // Check if this is from a bank sender
      const normalizedAddress = this.normalizePhoneNumber(data.address);
      console.log(`Normalized address: "${normalizedAddress}" from original: "${data.address}"`);
      
      // Log all available bank senders for debugging
      console.log('Available bank senders:', this.bankSenders.map(s => ({
        name: s.bank_name,
        number: s.sender_number,
        normalized: this.normalizePhoneNumber(s.sender_number)
      })));
      
      const matchingSender = this.bankSenders.find(sender => {
        const normalizedSender = this.normalizePhoneNumber(sender.sender_number);
        const matches = normalizedAddress.includes(normalizedSender) || normalizedSender.includes(normalizedAddress);
        console.log(`Comparing: "${normalizedAddress}" with "${normalizedSender}" - Match: ${matches}`);
        return matches;
      });
      
      if (matchingSender) {
        console.log(`✅ Found matching bank sender: ${matchingSender.bank_name}`);
        await this.processSms(data, matchingSender);
      } else {
        console.log(`❌ No matching bank sender found for: ${data.address}`);
      }
    } catch (error) {
      console.error('Error handling received SMS:', error);
    }
  }

  /**
   * Process an SMS message
   * @param {Object} sms - SMS object from the plugin
   * @param {Object} matchingSender - Matching bank sender
   */
  async processSms(sms, matchingSender) {
    try {
      console.log(`Processing SMS from ${matchingSender.bank_name}`);
      console.log(`SMS content: ${sms.body}`);
      
      // Process SMS with API key
      await bankSyncAPI.processSmsWithApiKey(matchingSender.api_key, sms.body);
      
      // Show success notification
      await Toast.show({
        text: `Bank transaction processed from ${matchingSender.bank_name}`,
        duration: 'short'
      });
    } catch (error) {
      console.error('Error processing SMS:', error);
      console.error('Error details:', error.message);
      
      // Show error notification
      await Toast.show({
        text: 'Failed to process bank SMS. Please try manually.',
        duration: 'short'
      });
    }
  }

  /**
   * Stop listening for SMS broadcasts
   * @returns {Promise<boolean>} Whether listening was stopped successfully
   */
  async stopListening() {
    if (!this.isInitialized) {
      return false;
    }

    try {
      // Remove listener
      if (this.listenerHandle) {
        await this.listenerHandle.remove();
        this.listenerHandle = null;
      }
      
      // Save listener state
      await Preferences.set({
        key: STORAGE_KEYS.SMS_LISTENER_ENABLED,
        value: 'false'
      });
      
      this.isListening = false;
      return true;
    } catch (error) {
      console.error('Error stopping SMS listener:', error);
      return false;
    }
  }

  /**
   * Get the last updated timestamp
   * @returns {Promise<string>} Last updated timestamp
   */
  async getLastUpdated() {
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEYS.LAST_UPDATED });
      return value || null;
    } catch (error) {
      console.error('Error getting last updated timestamp:', error);
      return null;
    }
  }

  /**
   * Check if SMS listener is enabled
   * @returns {Promise<boolean>} Whether listener is enabled
   */
  async isEnabled() {
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEYS.SMS_LISTENER_ENABLED });
      return value === 'true';
    } catch (error) {
      console.error('Error checking if SMS listener is enabled:', error);
      return false;
    }
  }

  /**
   * Process any pending SMS messages
   * @returns {Promise<boolean>} Whether processing was successful
   */
  async processPendingSms() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
      console.log('Processing pending SMS messages');
      await this.smsPlugin.processPendingSms();
      return true;
    } catch (error) {
      console.error('Error processing pending SMS messages:', error);
      return false;
    }
  }
}

// Create singleton instance
const smsBroadcastService = new SmsBroadcastService();

export default smsBroadcastService; 