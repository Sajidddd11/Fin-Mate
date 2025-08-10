import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.finmate.app',
  appName: 'Fin-Mate',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "#ffffffff",
      androidSplashResourceName: "splash",
      androidScaleType: "CENTER_CROP",
      showSpinner: true,
      androidSpinnerStyle: "large",
      spinnerColor: "#0085FF",
      splashFullScreen: true,
      splashImmersive: true,
    },
    LocalNotifications: {
      smallIcon: "ic_stat_name",
      iconColor: "#0085FF",
    },
    BluetoothLe: {
      displayStrings: {
        scanning: "Scanning for wallet devices...",
        cancel: "Cancel",
        availableDevices: "Available Wallet Devices",
        noDeviceFound: "No wallet devices found"
      },
      androidNeverForLocation: false,
      androidDisablePermissionChecks: false
    }
  },
  android: {
    permissions: [
      "android.permission.BLUETOOTH",
      "android.permission.BLUETOOTH_ADMIN",
      "android.permission.BLUETOOTH_SCAN",
      "android.permission.BLUETOOTH_CONNECT",
      "android.permission.ACCESS_FINE_LOCATION"
    ]
  }
};

export default config; 