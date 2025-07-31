// Bluetooth Wallet Service for ESP32 Integration
import { isNative } from "./capacitor-service";
import { transactionsAPI } from "./api";
import { BleClient, numberToUUID } from '@capacitor-community/bluetooth-le';

class BluetoothWalletService {
  constructor() {
    this.device = null;
    this.server = null;
    this.walletService = null;
    this.transactionCharacteristic = null;
    this.connectedAccountId = null;
    this.isConnecting = false;
    this.isInitialized = false;
    this.foundDevices = [];
    this.autoReconnectEnabled = true;
    
    // BLE UUIDs - these should match the ESP32 implementation
    this.WALLET_SERVICE_UUID = "19b10000-e8f2-537e-4f6c-d104768a1214"; // Custom service UUID
    this.TRANSACTION_CHARACTERISTIC_UUID = "19b10001-e8f2-537e-4f6c-d104768a1214"; // Custom characteristic UUID
    
    // Saved devices in local storage
    this.savedDevicesKey = "fin_mate_wallet_devices";
    this.savedDeviceNamesKey = "fin_mate_wallet_device_names";
    this.autoReconnectKey = "fin_mate_wallet_auto_reconnect";
  }

  // Initialize BLE client
  async initialize() {
    if (this.isInitialized) return;
    
    try {
      if (isNative()) {
        await BleClient.initialize();
      }
      this.isInitialized = true;
      
      // Check auto-reconnect setting
      this.autoReconnectEnabled = this.getAutoReconnectSetting();
      
      return true;
    } catch (error) {
      console.error("Error initializing BLE client:", error);
      throw error;
    }
  }
  
  // Get auto-reconnect setting from local storage
  getAutoReconnectSetting() {
    const setting = localStorage.getItem(this.autoReconnectKey);
    return setting === null ? true : setting === 'true';
  }
  
  // Set auto-reconnect setting
  setAutoReconnectSetting(enabled) {
    this.autoReconnectEnabled = enabled;
    localStorage.setItem(this.autoReconnectKey, enabled.toString());
  }

  // Check if Bluetooth is available
  async isBluetoothAvailable() {
    if (isNative()) {
      try {
        await this.initialize();
        return true;
      } catch (error) {
        return false;
      }
    } else {
      return !!navigator.bluetooth;
    }
  }

  // Check if a device is actually connected (not just saved)
  async isDeviceConnected(deviceId) {
    if (!deviceId) return false;
    
    try {
      await this.initialize();
      
      if (isNative()) {
        // For native platforms, check connection status using BleClient
        try {
          // Try to read a characteristic - this will fail if not connected
          await BleClient.read(
            deviceId,
            this.WALLET_SERVICE_UUID,
            this.TRANSACTION_CHARACTERISTIC_UUID
          );
          return true;
        } catch (error) {
          console.log("Device is not connected:", error);
          return false;
        }
      } else {
        // For web, we can't easily check connection status without the device object
        return false;
      }
    } catch (error) {
      console.error("Error checking device connection:", error);
      return false;
    }
  }

  // Check if device is already paired and connected
  async isDevicePaired(accountId) {
    const savedDevices = this.getSavedDevices();
    const deviceId = savedDevices[accountId];
    
    if (!deviceId) return false;
    
    // Check if the device is actually connected
    const isConnected = await this.isDeviceConnected(deviceId);
    
    // If not connected, remove from saved devices
    if (!isConnected) {
      this.removeDevice(accountId);
      return false;
    }
    
    return true;
  }

  // Get saved devices from local storage
  getSavedDevices() {
    const savedDevicesJson = localStorage.getItem(this.savedDevicesKey);
    return savedDevicesJson ? JSON.parse(savedDevicesJson) : {};
  }

  // Get saved device names from local storage
  getSavedDeviceNames() {
    const savedDeviceNamesJson = localStorage.getItem(this.savedDeviceNamesKey);
    return savedDeviceNamesJson ? JSON.parse(savedDeviceNamesJson) : {};
  }

  // Save device to local storage
  saveDevice(accountId, deviceId, deviceName = "ESP32 Wallet") {
    // Save device ID
    const savedDevices = this.getSavedDevices();
    savedDevices[accountId] = deviceId;
    localStorage.setItem(this.savedDevicesKey, JSON.stringify(savedDevices));
    
    // Save device name
    const savedDeviceNames = this.getSavedDeviceNames();
    savedDeviceNames[accountId] = deviceName;
    localStorage.setItem(this.savedDeviceNamesKey, JSON.stringify(savedDeviceNames));
  }

  // Get device name for an account
  getDeviceName(accountId) {
    const savedDeviceNames = this.getSavedDeviceNames();
    return savedDeviceNames[accountId] || "ESP32 Wallet";
  }

  // Get device ID for an account
  getDeviceId(accountId) {
    const savedDevices = this.getSavedDevices();
    return savedDevices[accountId] || null;
  }

  // Remove device from local storage
  removeDevice(accountId) {
    // Remove device ID
    const savedDevices = this.getSavedDevices();
    delete savedDevices[accountId];
    localStorage.setItem(this.savedDevicesKey, JSON.stringify(savedDevices));
    
    // Remove device name
    const savedDeviceNames = this.getSavedDeviceNames();
    delete savedDeviceNames[accountId];
    localStorage.setItem(this.savedDeviceNamesKey, JSON.stringify(savedDeviceNames));
  }
  
  // Get all paired accounts
  getPairedAccounts() {
    const savedDevices = this.getSavedDevices();
    return Object.keys(savedDevices);
  }

  // Auto reconnect to all paired devices
  async autoReconnectDevices() {
    if (!this.autoReconnectEnabled) return { success: false, message: "Auto-reconnect disabled" };
    
    try {
      await this.initialize();
      
      const pairedAccounts = this.getPairedAccounts();
      if (pairedAccounts.length === 0) {
        console.log("No paired devices found for auto-reconnect");
        return { success: false, message: "No paired devices found" };
      }
      
      console.log(`Found ${pairedAccounts.length} paired accounts to reconnect`);
      const reconnectResults = [];
      
      for (const accountId of pairedAccounts) {
        const deviceId = this.getDeviceId(accountId);
        const deviceName = this.getDeviceName(accountId);
        
        console.log(`Auto-reconnect: Processing device ${deviceName} (${deviceId}) for account ${accountId}`);
        
        try {
          console.log(`Attempting to reconnect to ${deviceName} (${deviceId}) for account ${accountId}...`);
          await this.reconnectDevice(accountId, deviceId);
          console.log(`Successfully reconnected to ${deviceName}`);
          reconnectResults.push({ 
            accountId, 
            deviceName, 
            success: true 
          });
        } catch (error) {
          console.error(`Failed to reconnect to ${deviceName} for account ${accountId}:`, error);
          reconnectResults.push({ 
            accountId, 
            deviceName, 
            success: false, 
            error: error.message 
          });
        }
      }
      
      const successCount = reconnectResults.filter(r => r.success).length;
      console.log(`Auto-reconnect completed: ${successCount}/${pairedAccounts.length} devices reconnected`);
      
      return {
        success: successCount > 0,
        message: `Reconnected to ${successCount}/${pairedAccounts.length} devices`,
        results: reconnectResults
      };
    } catch (error) {
      console.error("Error during auto-reconnect:", error);
      return { 
        success: false, 
        message: "Auto-reconnect failed", 
        error: error.message 
      };
    }
  }
  
  // Reconnect to a specific device
  async reconnectDevice(accountId, deviceId) {
    if (!deviceId || !accountId) {
      throw new Error("Missing device ID or account ID");
    }
    
    if (this.isConnecting) {
      throw new Error("Already connecting to a device");
    }
    
    this.isConnecting = true;
    
    try {
      await this.initialize();
      
      // For native platforms
      if (isNative()) {
        console.log(`Attempting to reconnect to device ${deviceId} for account ${accountId}`);
        
        // Try to connect directly with the device ID
        await BleClient.connect(deviceId, (disconnectedDeviceId) => {
          console.log(`Device disconnected: ${disconnectedDeviceId}`);
          // Handle disconnection if needed
          if (disconnectedDeviceId === deviceId) {
            this.removeDevice(accountId);
            this.device = null;
            this.connectedAccountId = null;
          }
        });
        
        console.log("Device connected successfully, waiting for stable connection");
        // Add a small delay to ensure connection is stable before setting up notifications
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Start notifications for the transaction characteristic with better logging
        console.log("Setting up notifications for transaction characteristic");
        await BleClient.startNotifications(
          deviceId,
          this.WALLET_SERVICE_UUID,
          this.TRANSACTION_CHARACTERISTIC_UUID,
          (value) => {
            console.log("Notification received from device:", deviceId);
            this.handleTransactionData({ target: { value } }, accountId);
          }
        );
        console.log("Notifications successfully set up");
        
        // Save the connected account ID and device
        this.connectedAccountId = accountId;
        this.device = { deviceId, name: this.getDeviceName(accountId) };
        
        this.isConnecting = false;
        return true;
      } else {
        // For web, we need to scan for the device again
        // Web Bluetooth doesn't support direct reconnection by ID
        this.isConnecting = false;
        throw new Error("Direct reconnection not supported in web browser");
      }
    } catch (error) {
      console.error("Error during reconnection:", error);
      this.isConnecting = false;
      throw error;
    }
  }

  // Scan for available devices
  async scanForDevices() {
    await this.initialize();
    this.foundDevices = [];
    
    try {
      if (isNative()) {
        // For Android, skip the native device picker and use manual scanning directly
        // This gives us more control over the UI
        console.log("Starting manual BLE scan...");
        
        return new Promise((resolve, reject) => {
          this.foundDevices = [];
          
          // Start scanning with callback
          BleClient.requestLEScan(
            { 
              services: [this.WALLET_SERVICE_UUID],
              // Allow duplicate results to ensure we catch all devices
              allowDuplicates: false
            },
            (result) => {
              console.log('Scanned device:', result);
              if (result && result.device) {
                // Ensure the device has a name for better UI display
                if (!result.device.name) {
                  result.device.name = "ESP32 Wallet";
                }
                
                // Check if this device is already in our list
                const existingDeviceIndex = this.foundDevices.findIndex(
                  d => d.deviceId === result.device.deviceId
                );
                
                if (existingDeviceIndex === -1) {
                  this.foundDevices.push(result.device);
                }
              }
            }
          ).catch(error => {
            console.error("Error starting scan:", error);
            reject(error);
          });
          
          // Scan for 10 seconds then return the first found device or null
          setTimeout(async () => {
            try {
              await BleClient.stopLEScan();
              console.log(`Found ${this.foundDevices.length} devices`);
              
              if (this.foundDevices.length > 0) {
                // If we found devices, select the first one
                this.device = this.foundDevices[0];
                resolve(this.device);
              } else {
                resolve(null);
              }
            } catch (err) {
              console.error("Error stopping scan:", err);
              reject(err);
            }
          }, 10000);
        });
      } else {
        // For web, use Web Bluetooth API
        this.device = await navigator.bluetooth.requestDevice({
          filters: [{ services: [this.WALLET_SERVICE_UUID] }]
        });
        
        // Ensure the device has a name for better UI display
        if (!this.device.name) {
          this.device.name = "ESP32 Wallet";
        }
        
        return this.device;
      }
    } catch (error) {
      console.error("Error scanning for Bluetooth devices:", error);
      throw error;
    }
  }

  // Connect to a specific device
  async connectToDevice(accountId, deviceId = null) {
    if (this.isConnecting) return;
    this.isConnecting = true;
    
    try {
      await this.initialize();
      
      // If deviceId is provided, try to reconnect to a saved device
      if (deviceId) {
        // For reconnection, we would need the device object which we don't have from just the ID
        // In a real implementation, we might need to scan again
        this.device = await this.scanForDevices();
      } else {
        // Scan for new device
        this.device = await this.scanForDevices();
      }
      
      if (!this.device) {
        this.isConnecting = false;
        throw new Error("No device selected");
      }
      
      if (isNative()) {
        // For Android, use the Capacitor plugin
        await BleClient.connect(this.device.deviceId, (disconnectedDeviceId) => {
          console.log(`Device disconnected: ${disconnectedDeviceId}`);
          // Handle disconnection if needed
          if (disconnectedDeviceId === this.device.deviceId) {
            this.removeDevice(this.connectedAccountId);
            this.device = null;
            this.connectedAccountId = null;
          }
        });
        
        // Start notifications for the transaction characteristic
        await BleClient.startNotifications(
          this.device.deviceId,
          this.WALLET_SERVICE_UUID,
          this.TRANSACTION_CHARACTERISTIC_UUID,
          (value) => this.handleTransactionData({ target: { value } }, accountId)
        );
      } else {
        // For web, use Web Bluetooth API
        this.server = await this.device.gatt.connect();
        
        // Get the wallet service
        this.walletService = await this.server.getPrimaryService(this.WALLET_SERVICE_UUID);
        
        // Get transaction characteristic
        this.transactionCharacteristic = await this.walletService.getCharacteristic(
          this.TRANSACTION_CHARACTERISTIC_UUID
        );
        
        // Set up notification listener for incoming transactions
        await this.transactionCharacteristic.startNotifications();
        this.transactionCharacteristic.addEventListener('characteristicvaluechanged', 
          (event) => this.handleTransactionData(event, accountId)
        );
        
        // Add disconnect event listener
        this.device.addEventListener('gattserverdisconnected', () => {
          console.log('Device disconnected');
          this.removeDevice(this.connectedAccountId);
          this.device = null;
          this.connectedAccountId = null;
        });
      }
      
      // Save the connected account ID
      this.connectedAccountId = accountId;
      
      // Save device for future connections
      const deviceName = this.device.name || "ESP32 Wallet";
      this.saveDevice(accountId, isNative() ? this.device.deviceId : this.device.id, deviceName);
      
      this.isConnecting = false;
      return true;
    } catch (error) {
      console.error("Error connecting to Bluetooth device:", error);
      this.isConnecting = false;
      throw error;
    }
  }

  // Disconnect from device
  async disconnect() {
    try {
      if (isNative()) {
        if (this.device) {
          // For Android, use the Capacitor plugin
          try {
            await BleClient.stopNotifications(
              this.device.deviceId,
              this.WALLET_SERVICE_UUID,
              this.TRANSACTION_CHARACTERISTIC_UUID
            );
          } catch (error) {
            console.error("Error stopping notifications:", error);
          }
          
          try {
            await BleClient.disconnect(this.device.deviceId);
          } catch (error) {
            console.error("Error disconnecting:", error);
          }
        }
      } else {
        // For web, use Web Bluetooth API
        if (this.device && this.device.gatt.connected) {
          if (this.transactionCharacteristic) {
            try {
              await this.transactionCharacteristic.stopNotifications();
            } catch (error) {
              console.error("Error stopping notifications:", error);
            }
          }
          
          try {
            this.device.gatt.disconnect();
          } catch (error) {
            console.error("Error disconnecting:", error);
          }
        }
      }
    } catch (error) {
      console.error("Error during disconnect:", error);
    } finally {
      this.device = null;
      this.server = null;
      this.walletService = null;
      this.transactionCharacteristic = null;
      this.connectedAccountId = null;
    }
  }

  // Handle incoming transaction data from the wallet device
  async handleTransactionData(event, accountId) {
    try {
      const value = event.target.value;
      let data;
      
      if (isNative()) {
        // For Android, the value is already a DataView
        const decoder = new TextDecoder('utf-8');
        data = decoder.decode(value);
      } else {
        // For web, decode the DataView
        const decoder = new TextDecoder('utf-8');
        data = decoder.decode(value);
      }
      
      console.log("Received transaction data:", data);
      
      // Parse the data - expected compact format: "amount:t"
      // where t is "i" for income or "e" for expense
      const [amountStr, type] = data.split(':');
      const amount = parseFloat(amountStr);
      
      // Convert compact type code to full type
      let fullType;
      if (type === 'i') {
        fullType = 'income';
      } else if (type === 'e') {
        fullType = 'expense';
      } else {
        console.error("Invalid transaction type received:", type);
        return;
      }
      
      if (isNaN(amount)) {
        console.error("Invalid amount received:", amountStr);
        return;
      }
      
      // Create transaction object
      const transaction = {
        type: fullType,
        amount: Math.abs(amount),
        date: new Date().toISOString(),
        description: `Wallet ${fullType === 'income' ? 'deposit' : 'payment'}`,
        category: fullType === 'income' ? 'other_income' : 'other_expense',
        from_account_id: fullType === 'expense' ? accountId : null,
        to_account_id: fullType === 'income' ? accountId : null,
      };
      
      console.log("Creating transaction:", transaction);
      
      // Submit transaction with better error handling
      try {
        const response = await transactionsAPI.create(transaction);
        console.log("Transaction created successfully:", response);
        
        // Dispatch custom event for transaction notification
        window.dispatchEvent(new CustomEvent('wallet-transaction', {
          detail: {
            transaction,
            response
          }
        }));
        
        // Return success status
        return {
          success: true,
          transaction,
          response
        };
      } catch (apiError) {
        console.error("API error creating transaction:", apiError);
        return {
          success: false,
          error: apiError.message,
          transaction
        };
      }
    } catch (error) {
      console.error("Error processing transaction data:", error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

// Export singleton instance
export const bluetoothWalletService = new BluetoothWalletService(); 