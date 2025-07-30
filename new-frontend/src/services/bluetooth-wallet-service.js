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
    
    // BLE UUIDs - these should match the ESP32 implementation
    this.WALLET_SERVICE_UUID = "19b10000-e8f2-537e-4f6c-d104768a1214"; // Custom service UUID
    this.TRANSACTION_CHARACTERISTIC_UUID = "19b10001-e8f2-537e-4f6c-d104768a1214"; // Custom characteristic UUID
    
    // Saved devices in local storage
    this.savedDevicesKey = "fin_mate_wallet_devices";
  }

  // Initialize BLE client
  async initialize() {
    if (this.isInitialized) return;
    
    try {
      if (isNative()) {
        await BleClient.initialize();
      }
      this.isInitialized = true;
    } catch (error) {
      console.error("Error initializing BLE client:", error);
      throw error;
    }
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

  // Check if device is already paired
  isDevicePaired(accountId) {
    const savedDevices = this.getSavedDevices();
    return !!savedDevices[accountId];
  }

  // Get saved devices from local storage
  getSavedDevices() {
    const savedDevicesJson = localStorage.getItem(this.savedDevicesKey);
    return savedDevicesJson ? JSON.parse(savedDevicesJson) : {};
  }

  // Save device to local storage
  saveDevice(accountId, deviceId) {
    const savedDevices = this.getSavedDevices();
    savedDevices[accountId] = deviceId;
    localStorage.setItem(this.savedDevicesKey, JSON.stringify(savedDevices));
  }

  // Remove device from local storage
  removeDevice(accountId) {
    const savedDevices = this.getSavedDevices();
    delete savedDevices[accountId];
    localStorage.setItem(this.savedDevicesKey, JSON.stringify(savedDevices));
  }

  // Scan for available devices
  async scanForDevices() {
    await this.initialize();
    this.foundDevices = [];
    
    try {
      if (isNative()) {
        // For Android, use the Capacitor plugin with requestDevice
        // This will show a native device picker UI
        try {
          const device = await BleClient.requestDevice({
            services: [this.WALLET_SERVICE_UUID],
            // Optional: you can add namePrefix filter if your ESP32 has a specific name prefix
            // namePrefix: "ESP32"
          });
          
          if (device) {
            console.log("Selected device:", device);
            this.device = device;
            return device;
          } else {
            console.log("No device selected");
            return null;
          }
        } catch (error) {
          // If the user cancels the picker or there's an error, 
          // fall back to manual scanning
          console.log("Device picker failed, falling back to manual scan:", error);
          
          return new Promise((resolve, reject) => {
            this.foundDevices = [];
            
            // Start scanning with callback
            BleClient.requestLEScan(
              { services: [this.WALLET_SERVICE_UUID] },
              (result) => {
                console.log('Scanned device:', result);
                if (result && result.device) {
                  this.foundDevices.push(result.device);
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
        }
      } else {
        // For web, use Web Bluetooth API
        this.device = await navigator.bluetooth.requestDevice({
          filters: [{ services: [this.WALLET_SERVICE_UUID] }]
        });
        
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
      }
      
      // Save the connected account ID
      this.connectedAccountId = accountId;
      
      // Save device for future connections
      this.saveDevice(accountId, isNative() ? this.device.deviceId : this.device.id);
      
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
      
      // Parse the data - expected format: "amount:type"
      // where type is "income" or "expense"
      const [amountStr, type] = data.split(':');
      const amount = parseFloat(amountStr);
      
      if (isNaN(amount) || !['income', 'expense'].includes(type)) {
        console.error("Invalid transaction data received:", data);
        return;
      }
      
      // Create transaction object
      const transaction = {
        type: type,
        amount: Math.abs(amount),
        date: new Date().toISOString(),
        description: `Wallet ${type === 'income' ? 'deposit' : 'payment'}`,
        category: type === 'income' ? 'other_income' : 'other_expense',
        from_account_id: type === 'expense' ? accountId : null,
        to_account_id: type === 'income' ? accountId : null,
      };
      
      console.log("Creating transaction:", transaction);
      
      // Submit transaction
      await transactionsAPI.create(transaction);
      
      // Return success status
      return {
        success: true,
        transaction
      };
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