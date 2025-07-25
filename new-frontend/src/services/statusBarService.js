import { StatusBar } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

class StatusBarService {
  constructor() {
    this.isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    this.isInitialized = false;
    console.log('StatusBarService initialized:', { isAndroid: this.isAndroid, platform: Capacitor.getPlatform() });
  }

  async initialize() {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping initialization');
      return;
    }

    // Prevent multiple initializations
    if (this.isInitialized) {
      console.log('StatusBarService: Already initialized, skipping');
      return;
    }

    try {
      console.log('StatusBarService: Initializing status bar...');
      
      // Show the status bar
      await StatusBar.show();
      console.log('StatusBarService: Status bar shown');
      
      // Ensure status bar doesn't overlay the webview
      await StatusBar.setOverlaysWebView({ overlay: false });
      console.log('StatusBarService: Status bar overlay disabled');
      
      // Get current theme from localStorage or default to light
      const theme = localStorage.getItem('theme') || 'light';
      console.log('StatusBarService: Current theme from localStorage:', theme);
      
      // Set initial status bar style based on current theme
      await this.setStatusBarStyle(theme, true);
      
      console.log('StatusBarService: Status bar initialized successfully with theme:', theme);
      this.isInitialized = true;
    } catch (error) {
      console.error('StatusBarService: Error initializing status bar:', error);
    }
  }

  async setStatusBarStyle(theme, isInitial = false) {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping setStatusBarStyle');
      return;
    }

    try {
      console.log('StatusBarService: Setting status bar style for theme:', theme);
      
      if (theme === 'dark') {
        await this.setDarkStyle(isInitial);
      } else {
        await this.setLightStyle(isInitial);
      }
      
      // Single retry after a short delay to ensure it's applied
      if (!isInitial) {
        setTimeout(async () => {
          try {
            if (theme === 'dark') {
              await StatusBar.setStyle({ style: 'light' });
              await StatusBar.setBackgroundColor({ color: '#1f2937' });
              console.log('StatusBarService: Retry - Dark style applied');
            } else {
              await StatusBar.setStyle({ style: 'dark' });
              await StatusBar.setBackgroundColor({ color: '#ffffff' });
              console.log('StatusBarService: Retry - Light style applied');
            }
          } catch (error) {
            console.error('StatusBarService: Error in retry:', error);
          }
        }, 500);
      }
      
    } catch (error) {
      console.error('StatusBarService: Error setting status bar style:', error);
    }
  }

  async setLightStyle(isInitial = false) {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping setLightStyle');
      return;
    }
    
    try {
      console.log('StatusBarService: Setting light style (dark text)...');
      
      // First ensure status bar is visible and not overlaying (only during initialization)
      if (isInitial) {
        await StatusBar.show();
        await StatusBar.setOverlaysWebView({ overlay: false });
      }
      
      // Set background color first
      await StatusBar.setBackgroundColor({ color: '#ffffff' });
      console.log('StatusBarService: Status bar background color set to white');
      
      // Wait a bit before setting style
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Set status bar style to dark (for light content - black icons)
      await StatusBar.setStyle({ style: 'dark' });
      console.log('StatusBarService: Status bar style set to dark');
      
      console.log('StatusBarService: Light style applied successfully');
    } catch (error) {
      console.error('StatusBarService: Error setting light status bar style:', error);
    }
  }

  async setDarkStyle(isInitial = false) {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping setDarkStyle');
      return;
    }
    
    try {
      console.log('StatusBarService: Setting dark style (light text)...');
      
      // First ensure status bar is visible and not overlaying (only during initialization)
      if (isInitial) {
        await StatusBar.show();
        await StatusBar.setOverlaysWebView({ overlay: false });
      }
      
      // Set background color first
      await StatusBar.setBackgroundColor({ color: '#1f2937' });
      console.log('StatusBarService: Status bar background color set to dark');
      
      // Wait a bit before setting style
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Set status bar style to light (for dark content - white icons)
      await StatusBar.setStyle({ style: 'light' });
      console.log('StatusBarService: Status bar style set to light');
      
      console.log('StatusBarService: Dark style applied successfully');
    } catch (error) {
      console.error('StatusBarService: Error setting dark status bar style:', error);
    }
  }

  // Method to force refresh status bar (for debugging)
  async forceRefresh() {
    if (!this.isAndroid) return;
    
    try {
      console.log('StatusBarService: Force refreshing status bar...');
      
      const theme = localStorage.getItem('theme') || 'light';
      console.log('StatusBarService: Current theme for force refresh:', theme);
      
      // Set style again without hiding/showing
      if (theme === 'dark') {
        await StatusBar.setStyle({ style: 'light' });
        await StatusBar.setBackgroundColor({ color: '#1f2937' });
      } else {
        await StatusBar.setStyle({ style: 'dark' });
        await StatusBar.setBackgroundColor({ color: '#ffffff' });
      }
      
      console.log('StatusBarService: Force refresh completed');
    } catch (error) {
      console.error('StatusBarService: Error in force refresh:', error);
    }
  }

  async hide() {
    if (!this.isAndroid) return;
    
    try {
      await StatusBar.hide();
      console.log('StatusBarService: Status bar hidden');
    } catch (error) {
      console.error('StatusBarService: Error hiding status bar:', error);
    }
  }

  async show() {
    if (!this.isAndroid) return;
    
    try {
      await StatusBar.show();
      console.log('StatusBarService: Status bar shown');
    } catch (error) {
      console.error('StatusBarService: Error showing status bar:', error);
    }
  }
}

const statusBarService = new StatusBarService();
export default statusBarService; 