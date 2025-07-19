import { isNative } from '@/services/capacitor-service';

const appConfig = {
  // Android-specific configurations
  android: {
    // Skip landing page on Android and go directly to auth/dashboard
    skipLandingPage: isNative(),
    // Show splash screen on Android
    showSplashScreen: isNative(),
    // Status bar configuration
    statusBar: {
      show: isNative(),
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

export default appConfig; 