import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { bluetoothWalletService } from "@/services/bluetooth-wallet-service";
import { useToast } from "@/hooks/use-toast";
import { Bluetooth, Loader2, Check, X, RefreshCw, Smartphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { isNative } from "@/services/capacitor-service";

export const BluetoothWalletModal = ({ isOpen, onClose, account }) => {
  const { toast } = useToast();
  const [isScanning, setIsScanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [deviceName, setDeviceName] = useState("");
  const [foundDevices, setFoundDevices] = useState([]);
  const [error, setError] = useState("");
  const [isBluetoothAvailable, setIsBluetoothAvailable] = useState(true);
  
  // Check Bluetooth availability and if device is already paired on mount
  useEffect(() => {
    const checkBluetooth = async () => {
      if (account && isOpen) {
        try {
          const available = await bluetoothWalletService.isBluetoothAvailable();
          setIsBluetoothAvailable(available);
          
          if (!available) {
            setError("Bluetooth is not available on this device");
            return;
          }
          
          // Check if device is paired and actually connected
          const isPaired = await bluetoothWalletService.isDevicePaired(account.id);
          setIsConnected(isPaired);
          
          if (isPaired) {
            // Get the device name from saved devices
            setDeviceName(bluetoothWalletService.getDeviceName(account.id));
          }
        } catch (err) {
          console.error("Error checking Bluetooth:", err);
          setError("Failed to initialize Bluetooth. Please check your device settings.");
          setIsBluetoothAvailable(false);
        }
      }
    };
    
    checkBluetooth();
  }, [account, isOpen]);
  
  const handleScanForDevices = async () => {
    if (!isBluetoothAvailable) {
      setError("Bluetooth is not available on this device");
      return;
    }
    
    setIsScanning(true);
    setError("");
    setDeviceName("");
    setFoundDevices([]);
    
    toast({
      title: "Scanning for wallet devices",
      description: "This may take up to 10 seconds. Please make sure your ESP32 wallet is powered on and nearby.",
    });
    
    try {
      // Access the foundDevices array directly from the service
      const device = await bluetoothWalletService.scanForDevices();
      
      // Get all found devices from the service
      const devices = bluetoothWalletService.foundDevices || [];
      setFoundDevices(devices);
      
      if (devices.length > 0) {
        // If we have at least one device, select it by default
        setDeviceName(devices[0].name || "ESP32 Wallet");
        
        toast({
          title: `Found ${devices.length} device(s)!`,
          description: "Select a device to connect",
        });
      } else {
        setError("No compatible wallet devices found. Please make sure your device is powered on and in range.");
        toast({
          title: "No devices found",
          description: "Make sure your ESP32 wallet is powered on and within range.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error scanning for devices:", error);
      setError("Failed to scan for devices. Please try again.");
      toast({
        title: "Scan failed",
        description: error.message || "Failed to scan for devices",
        variant: "destructive",
      });
    } finally {
      setIsScanning(false);
    }
  };
  
  const handleSelectDevice = (device) => {
    bluetoothWalletService.device = device;
    setDeviceName(device.name || "ESP32 Wallet");
  };
  
  const handleConnectDevice = async () => {
    if (!account) return;
    
    setIsConnecting(true);
    setError("");
    
    try {
      await bluetoothWalletService.connectToDevice(account.id);
      setIsConnected(true);
      toast({
        title: "Wallet Connected! 🎉",
        description: "Your physical wallet is now connected to this account.",
      });
    } catch (error) {
      console.error("Error connecting to device:", error);
      setError("Failed to connect to device. Please try again.");
    } finally {
      setIsConnecting(false);
    }
  };
  
  const handleDisconnectDevice = async () => {
    try {
      await bluetoothWalletService.disconnect();
      bluetoothWalletService.removeDevice(account.id);
      setIsConnected(false);
      setDeviceName("");
      toast({
        title: "Wallet Disconnected",
        description: "Your physical wallet has been disconnected from this account.",
      });
    } catch (error) {
      console.error("Error disconnecting device:", error);
      setError("Failed to disconnect device. Please try again.");
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Bluetooth className="h-5 w-5 text-blue-500" />
            <span>Connect Physical Wallet</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {!isBluetoothAvailable ? (
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-md">
              <p className="text-red-600 dark:text-red-400">
                Bluetooth is not available on this device. Please check your device settings and permissions.
              </p>
            </div>
          ) : account && account.type === "cash" ? (
            <>
              <div className="space-y-2">
                <Label>Account</Label>
                <div className="flex items-center space-x-2 p-2 border rounded-md bg-gray-50 dark:bg-gray-800">
                  <span>{account.name}</span>
                  <Badge variant="outline">Cash</Badge>
                </div>
              </div>
              
              {isConnected ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded-md bg-green-50 dark:bg-green-900/20">
                    <div className="flex items-center space-x-2">
                      <Check className="h-5 w-5 text-green-500" />
                      <div>
                        <p className="font-medium">Connected to {deviceName}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          Your physical wallet is ready to use
                        </p>
                      </div>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={handleDisconnectDevice}
                    >
                      Disconnect
                    </Button>
                  </div>
                  
                  <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded-md">
                    <h3 className="font-medium mb-2">How to use your wallet</h3>
                    <ul className="text-sm space-y-1 list-disc pl-4">
                      <li>Enter amounts using the keypad on your physical wallet</li>
                      <li>Press the "Income" button to add funds</li>
                      <li>Press the "Expense" button to record spending</li>
                      <li>Transactions will automatically sync to this account</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {foundDevices.length > 0 ? (
                    <div className="space-y-3">
                      <Label>Available Devices</Label>
                      <div className="max-h-[200px] overflow-y-auto space-y-2 border rounded-md p-2 bg-gray-50 dark:bg-gray-800">
                        {foundDevices.map((device, index) => (
                          <div 
                            key={device.deviceId || index}
                            className={`flex items-center justify-between p-2 rounded-md cursor-pointer ${
                              deviceName === (device.name || "ESP32 Wallet") 
                                ? "bg-blue-100 dark:bg-blue-900/30" 
                                : "hover:bg-gray-100 dark:hover:bg-gray-700"
                            }`}
                            onClick={() => handleSelectDevice(device)}
                          >
                            <div className="flex items-center space-x-2">
                              <Smartphone className="h-4 w-4 text-blue-500" />
                              <span className="font-medium">{device.name || "ESP32 Wallet"}</span>
                            </div>
                            {deviceName === (device.name || "ESP32 Wallet") && (
                              <Check className="h-4 w-4 text-blue-500" />
                            )}
                          </div>
                        ))}
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleScanForDevices}
                          disabled={isScanning}
                        >
                          {isScanning ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Scanning...
                            </>
                          ) : (
                            <>
                              <RefreshCw className="h-4 w-4 mr-2" />
                              Scan Again
                            </>
                          )}
                        </Button>
                        
                        <Button 
                          onClick={handleConnectDevice}
                          disabled={isConnecting || !deviceName}
                        >
                          {isConnecting ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Connecting...
                            </>
                          ) : (
                            "Connect"
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center p-6 border rounded-md border-dashed bg-gray-50 dark:bg-gray-800">
                      <Bluetooth className="h-12 w-12 text-blue-500 mb-4" />
                      <p className="text-center text-gray-600 dark:text-gray-400 mb-4">
                        No wallet device found. Click below to scan for available devices.
                      </p>
                      <Button 
                        onClick={handleScanForDevices}
                        disabled={isScanning}
                      >
                        {isScanning ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Scanning...
                          </>
                        ) : (
                          <>
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Scan for Devices
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                  
                  {error && (
                    <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-md flex items-center space-x-2">
                      <X className="h-4 w-4" />
                      <span>{error}</span>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-md">
              <p className="text-yellow-600 dark:text-yellow-400">
                Physical wallet connection is only available for cash accounts.
              </p>
            </div>
          )}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}; 