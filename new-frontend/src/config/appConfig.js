import { isNative } from '@/services/capacitor-service';

// Debug logging
console.log('AppConfig: isNative() =', isNative());
console.log('AppConfig: Capacitor.isNativePlatform() =', window.Capacitor?.isNativePlatform?.());

const appConfig = {
  // Android-specific configurations
  android: {
    // Skip landing page on Android and go directly to auth/dashboard
    skipLandingPage: isNative() && window.Capacitor?.getPlatform?.() === 'android',
    // Show splash screen on Android
    showSplashScreen: isNative() && window.Capacitor?.getPlatform?.() === 'android',
    // Status bar configuration
    statusBar: {
      show: isNative() && window.Capacitor?.getPlatform?.() === 'android',
      overlay: false,
      style: 'dark'
    }
  },
  
  // General app configurations
  app: {
    name: 'Fin-Mate',
    version: '1.0.0',
    description: 'Your Financial Companion'
  },
  
  // Feature flags
  features: {
    // Enable/disable specific features
    budgets: true,
    goals: true,
    analytics: true,
    houseManagement: true,
    finmateAI: true
  }
};

// Debug logging
console.log('AppConfig loaded:', appConfig);

export default appConfig; 