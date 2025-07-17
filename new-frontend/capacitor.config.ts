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
      backgroundColor: '#121212',
      style: 'dark',
      overlaysWebView: true
    },
    SplashScreen: {
      backgroundColor: '#121212',
      androidSplashResourceName: 'splash',
      showSpinner: false
    }
  },
  android: {
    backgroundColor: '#121212'
  }
};

export default config; 