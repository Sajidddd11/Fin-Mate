import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Toast } from '@capacitor/toast';
import { Preferences } from '@capacitor/preferences';
import { bankSyncAPI } from './api';

// Constants for storage keys
const STORAGE_KEYS = {
  SMS_SENDERS: 'finmate_bank_sms_senders',
  LAST_UPDATED: 'finmate_bank_sms_last_updated',
  SMS_LISTENER_ENABLED: 'finmate_sms_listener_enabled',
  LAST_CHECK_TIMESTAMP: 'finmate_sms_last_check_timestamp'
};

class SmsListenerService {
  constructor() {
    this.isNative = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    this.smsPlugin = null;
    this.smsPermissionStatus = null;
    this.bankSenders = [];
    this.isInitialized = false;
    this.isListening = false;
    this.checkInterval = null;
  }

  /**
   * Initialize the SMS listener service
   * @returns {Promise<boolean>} Whether initialization was successful
   */
  async initialize() {
    if (!this.isNative) {
      console.log('SMS Listener is only available on Android native platform');
      return false;
    }

    try {
      // Import the SMS plugin
      const { SMSInboxReader } = await import('capacitor-sms-inbox');
      this.smsPlugin = SMSInboxReader;
      
      // Load saved bank senders from storage
      await this.loadBankSendersFromStorage();
      
      // Register app state change listeners
      App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          this.refreshBankSenders();
        }
      });
      
      this.isInitialized = true;
      
      // Check if listener was previously enabled and restart if needed
      const { value } = await Preferences.get({ key: STORAGE_KEYS.SMS_LISTENER_ENABLED });
      if (value === 'true') {
        await this.startListening();
      }
      
      return true;
    } catch (error) {
      console.error('Failed to initialize SMS listener service:', error);
      return false;
    }
  }

  /**
   * Check if SMS permission is granted
   * @returns {Promise<boolean>} Whether permission is granted
   */
  async checkSmsPermission() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
      const permissionStatus = await this.smsPlugin.checkPermissions();
      this.smsPermissionStatus = permissionStatus.sms === 'granted';
      return this.smsPermissionStatus;
    } catch (error) {
      console.error('Error checking SMS permission:', error);
      return false;
    }
  }

  /**
   * Request SMS permission
   * @returns {Promise<boolean>} Whether permission was granted
   */
  async requestSmsPermission() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
      const permissionStatus = await this.smsPlugin.requestPermissions();
      this.smsPermissionStatus = permissionStatus.sms === 'granted';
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
   * Start listening for SMS messages
   * @returns {Promise<boolean>} Whether listening was started successfully
   */
  async startListening() {
    if (!this.isInitialized || !this.smsPlugin) {
      return false;
    }

    try {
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

      // Start the polling interval
      this.startPolling();
      
      // Save listener state
      await Preferences.set({
        key: STORAGE_KEYS.SMS_LISTENER_ENABLED,
        value: 'true'
      });
      
      this.isListening = true;
      return true;
    } catch (error) {
      console.error('Error starting SMS listener:', error);
      return false;
    }
  }

  /**
   * Start polling for new SMS messages
   */
  startPolling() {
    // Clear any existing interval
    this.stopPolling();
    
    // Get the last check timestamp or use current time
    this.getLastCheckTimestamp().then(timestamp => {
      this.lastCheckTimestamp = timestamp || Date.now();
      
      // Start polling every 10 seconds (reduced for testing)
      this.checkInterval = setInterval(() => {
        this.checkForNewSms();
      }, 10000);
      
      // Also check immediately
      this.checkForNewSms();
    });
  }

  /**
   * Stop polling for new SMS messages
   */
  stopPolling() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  /**
   * Check for new SMS messages
   */
  async checkForNewSms() {
    try {
      if (!this.isInitialized || !this.smsPlugin || this.bankSenders.length === 0) {
        return;
      }
      
      const currentTime = Date.now();
      const minDate = this.lastCheckTimestamp;
      
      // Get all bank sender addresses
      const bankAddresses = this.bankSenders.map(sender => sender.sender_number);
      console.log('Looking for SMS from these bank numbers:', bankAddresses);
      
      // Check for new messages
      const result = await this.smsPlugin.getSMSList({
        filter: {
          type: 1, // INBOX
          minDate,
          maxCount: 20
        }
      });
      
      if (result && result.smsList && result.smsList.length > 0) {
        console.log(`Found ${result.smsList.length} new messages`);
        
        // Log all messages for debugging
        console.log('All SMS messages received:', JSON.stringify(result.smsList, null, 2));
        
        // Process each SMS that matches our bank senders
        for (const sms of result.smsList) {
          console.log(`SMS from: ${sms.address}, date: ${new Date(sms.date).toLocaleString()}`);
          console.log(`Message content: ${sms.body}`);
          
          // Normalize the phone number by removing +, country code, and any special characters
          const normalizedAddress = this.normalizePhoneNumber(sms.address);
          
          const matchingSender = this.bankSenders.find(sender => {
            const normalizedSender = this.normalizePhoneNumber(sender.sender_number);
            return normalizedAddress.includes(normalizedSender) || normalizedSender.includes(normalizedAddress);
          });
          
          if (matchingSender) {
            console.log(`✅ Found matching bank sender: ${matchingSender.bank_name}`);
            await this.processSms(sms, matchingSender);
          } else {
            console.log(`❌ No matching bank sender found for: ${sms.address}`);
          }
        }
      } else {
        console.log('No new SMS messages found');
        if (result && result.smsList) {
          console.log('SMS list was empty');
        } else {
          console.log('SMS result was invalid:', result);
        }
      }
      
      // Update the last check timestamp
      this.lastCheckTimestamp = currentTime;
      await this.saveLastCheckTimestamp(currentTime);
      
    } catch (error) {
      console.error('Error checking for new SMS:', error);
    }
  }

  /**
   * Normalize a phone number by removing country code, +, and special characters
   * @param {string} phoneNumber - Phone number to normalize
   * @returns {string} Normalized phone number
   */
  normalizePhoneNumber(phoneNumber) {
    if (!phoneNumber) return '';
    
    // Remove +, spaces, dashes, and other special characters
    let normalized = phoneNumber.replace(/[+\s\-()]/g, '');
    
    // If it starts with a country code (assuming Bangladesh 880 or similar), remove it
    // This handles numbers like +8801729020181 -> 01729020181
    if (normalized.length > 10) {
      const countryCodeLength = normalized.length - 10;
      if (countryCodeLength > 0 && countryCodeLength <= 3) {
        normalized = normalized.substring(countryCodeLength);
      }
    }
    
    return normalized;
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
   * Manually trigger a check for new SMS messages
   * This can be called from UI components for testing
   * @returns {Promise<Array>} Array of processed messages or empty array
   */
  async manualCheckForSms() {
    try {
      if (!this.isInitialized || !this.smsPlugin) {
        console.log('SMS plugin not initialized');
        return [];
      }

      if (!this.smsPermissionStatus) {
        const hasPermission = await this.checkSmsPermission();
        if (!hasPermission) {
          console.log('No SMS permission');
          return [];
        }
      }

      console.log('Manual SMS check triggered');
      
      // For manual check, we'll look at messages from the last hour
      const oneHourAgo = Date.now() - (60 * 60 * 1000);
      
      // Get all bank sender addresses
      const bankAddresses = this.bankSenders.map(sender => sender.sender_number);
      console.log('Looking for SMS from these bank numbers:', bankAddresses);
      
      // Check for messages
      const result = await this.smsPlugin.getSMSList({
        filter: {
          type: 1, // INBOX
          minDate: oneHourAgo,
          maxCount: 50 // Get more messages for manual check
        }
      });
      
      const processedMessages = [];
      
      if (result && result.smsList && result.smsList.length > 0) {
        console.log(`Manual check found ${result.smsList.length} messages from the last hour`);
        console.log('All SMS messages received:', JSON.stringify(result.smsList, null, 2));
        
        // Process each SMS
        for (const sms of result.smsList) {
          console.log(`SMS from: ${sms.address}, date: ${new Date(sms.date).toLocaleString()}`);
          console.log(`Message content: ${sms.body}`);
          
          processedMessages.push({
            address: sms.address,
            body: sms.body,
            date: new Date(sms.date).toLocaleString()
          });
          
          // Normalize the phone number by removing +, country code, and any special characters
          const normalizedAddress = this.normalizePhoneNumber(sms.address);
          
          const matchingSender = this.bankSenders.find(sender => {
            const normalizedSender = this.normalizePhoneNumber(sender.sender_number);
            return normalizedAddress.includes(normalizedSender) || normalizedSender.includes(normalizedAddress);
          });
          
          if (matchingSender) {
            console.log(`✅ Found matching bank sender: ${matchingSender.bank_name}`);
            await this.processSms(sms, matchingSender);
          } else {
            console.log(`❌ No matching bank sender found for: ${sms.address}`);
          }
        }
      } else {
        console.log('No SMS messages found in the last hour');
      }
      
      return processedMessages;
    } catch (error) {
      console.error('Error in manual SMS check:', error);
      return [];
    }
  }

  /**
   * Stop listening for SMS messages
   * @returns {Promise<boolean>} Whether listening was stopped successfully
   */
  async stopListening() {
    if (!this.isInitialized) {
      return false;
    }

    try {
      // Stop polling
      this.stopPolling();
      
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
   * Get the last check timestamp
   * @returns {Promise<number>} Last check timestamp
   */
  async getLastCheckTimestamp() {
    try {
      const { value } = await Preferences.get({ key: STORAGE_KEYS.LAST_CHECK_TIMESTAMP });
      return value ? parseInt(value, 10) : null;
    } catch (error) {
      console.error('Error getting last check timestamp:', error);
      return null;
    }
  }

  /**
   * Save the last check timestamp
   * @param {number} timestamp - Timestamp to save
   */
  async saveLastCheckTimestamp(timestamp) {
    try {
      await Preferences.set({
        key: STORAGE_KEYS.LAST_CHECK_TIMESTAMP,
        value: timestamp.toString()
      });
    } catch (error) {
      console.error('Error saving last check timestamp:', error);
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
}

// Create singleton instance
const smsListenerService = new SmsListenerService();

export default smsListenerService; 