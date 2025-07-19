import { Capacitor } from '@capacitor/core';

class NativeStatusBarService {
  constructor() {
    this.isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    console.log('NativeStatusBarService initialized:', { isAndroid: this.isAndroid, platform: Capacitor.getPlatform() });
  }

  async setDarkStyle() {
    if (!this.isAndroid) {
      console.log('NativeStatusBarService: Not on Android, skipping setDarkStyle');
      return;
    }
    
    try {
      console.log('NativeStatusBarService: Setting dark style via native plugin...');
      
      // Use the native plugin to set status bar style
      const { StatusBar } = await import('@/android/app/src/main/java/com/finmate/app/StatusBarPlugin');
      
      // Call the native method
      await StatusBar.setStyle({ isDark: true });
      console.log('NativeStatusBarService: Dark style applied successfully via native plugin');
    } catch (error) {
      console.error('NativeStatusBarService: Error setting dark status bar style:', error);
      
      // Fallback to Capacitor StatusBar plugin
      try {
        const { StatusBar } = await import('@capacitor/status-bar');
        await StatusBar.setStyle({ style: 'light' });
        await StatusBar.setBackgroundColor({ color: '#1f2937' });
        console.log('NativeStatusBarService: Fallback to Capacitor StatusBar plugin successful');
      } catch (fallbackError) {
        console.error('NativeStatusBarService: Fallback also failed:', fallbackError);
      }
    }
  }

  async setLightStyle() {
    if (!this.isAndroid) {
      console.log('NativeStatusBarService: Not on Android, skipping setLightStyle');
      return;
    }
    
    try {
      console.log('NativeStatusBarService: Setting light style via native plugin...');
      
      // Use the native plugin to set status bar style
      const { StatusBar } = await import('@/android/app/src/main/java/com/finmate/app/StatusBarPlugin');
      
      // Call the native method
      await StatusBar.setStyle({ isDark: false });
      console.log('NativeStatusBarService: Light style applied successfully via native plugin');
    } catch (error) {
      console.error('NativeStatusBarService: Error setting light status bar style:', error);
      
      // Fallback to Capacitor StatusBar plugin
      try {
        const { StatusBar } = await import('@capacitor/status-bar');
        await StatusBar.setStyle({ style: 'dark' });
        await StatusBar.setBackgroundColor({ color: '#ffffff' });
        console.log('NativeStatusBarService: Fallback to Capacitor StatusBar plugin successful');
      } catch (fallbackError) {
        console.error('NativeStatusBarService: Fallback also failed:', fallbackError);
      }
    }
  }

  async setStatusBarStyle(theme) {
    if (!this.isAndroid) {
      console.log('NativeStatusBarService: Not on Android, skipping setStatusBarStyle');
      return;
    }

    try {
      console.log('NativeStatusBarService: Setting status bar style for theme:', theme);
      
      if (theme === 'dark') {
        await this.setDarkStyle();
      } else {
        await this.setLightStyle();
      }
      
      // Retry after a short delay to ensure it's applied
      setTimeout(async () => {
        try {
          if (theme === 'dark') {
            await this.setDarkStyle();
            console.log('NativeStatusBarService: Retry - Dark style applied');
          } else {
            await this.setLightStyle();
            console.log('NativeStatusBarService: Retry - Light style applied');
          }
        } catch (error) {
          console.error('NativeStatusBarService: Error in retry:', error);
        }
      }, 500);
      
    } catch (error) {
      console.error('NativeStatusBarService: Error setting status bar style:', error);
    }
  }
}

const nativeStatusBarService = new NativeStatusBarService();
export default nativeStatusBarService; 