import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.finmate.app',
  appName: 'Fin-Mate',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    SmsReceiver: {
      pluginName: 'SmsReceiver'
    },
    StatusBar: {
      backgroundColor: '#1f2937',
      style: 'light',
      overlaysWebView: false
    },
    SplashScreen: {
      backgroundColor: '#121212',
      androidSplashResourceName: 'splash',
      showSpinner: false
    }
  },
  android: {
    backgroundColor: '#121212',
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false
  }
};

export default config; 