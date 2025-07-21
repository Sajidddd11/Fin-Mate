import { StatusBar } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

class StatusBarService {
  constructor() {
    this.isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
    console.log('StatusBarService initialized:', { isAndroid: this.isAndroid, platform: Capacitor.getPlatform() });
  }

  async initialize() {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping initialization');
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
      
      // Set initial status bar style based on current theme with retry
      await this.setStatusBarStyle(theme);
      
      console.log('StatusBarService: Status bar initialized successfully with theme:', theme);
    } catch (error) {
      console.error('StatusBarService: Error initializing status bar:', error);
    }
  }

  async setStatusBarStyle(theme) {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping setStatusBarStyle');
      return;
    }

    try {
      console.log('StatusBarService: Setting status bar style for theme:', theme);
      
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
            console.log('StatusBarService: Retry - Dark style applied');
          } else {
            await this.setLightStyle();
            console.log('StatusBarService: Retry - Light style applied');
          }
        } catch (error) {
          console.error('StatusBarService: Error in retry:', error);
        }
      }, 500);
      
    } catch (error) {
      console.error('StatusBarService: Error setting status bar style:', error);
    }
  }

  async setLightStyle() {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping setLightStyle');
      return;
    }
    
    try {
      console.log('StatusBarService: Setting light style (dark text)...');
      
      // First ensure status bar is visible and not overlaying
      await StatusBar.show();
      await StatusBar.setOverlaysWebView({ overlay: false });
      
      // Set background color first
      await StatusBar.setBackgroundColor({ color: '#ffffff' });
      console.log('StatusBarService: Status bar background color set to white');
      
      // Wait a bit before setting style
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Set status bar style to dark (for light content - black icons)
      await StatusBar.setStyle({ style: 'dark' });
      console.log('StatusBarService: Status bar style set to dark');
      
      // Force the status bar to update by hiding and showing it
      setTimeout(async () => {
        try {
          await StatusBar.hide();
          await new Promise(resolve => setTimeout(resolve, 50));
          await StatusBar.show();
          await StatusBar.setStyle({ style: 'dark' });
          await StatusBar.setBackgroundColor({ color: '#ffffff' });
          console.log('StatusBarService: Force refresh completed for light style');
        } catch (error) {
          console.error('StatusBarService: Error in force refresh:', error);
        }
      }, 200);
      
      // Multiple retries with different delays
      const retryDelays = [500, 1000, 2000];
      
      for (let i = 0; i < retryDelays.length; i++) {
        setTimeout(async () => {
          try {
            console.log(`StatusBarService: Retry ${i + 1} - Setting light style...`);
            await StatusBar.setStyle({ style: 'dark' });
            await StatusBar.setBackgroundColor({ color: '#ffffff' });
            console.log(`StatusBarService: Retry ${i + 1} completed`);
          } catch (error) {
            console.error(`StatusBarService: Error in retry ${i + 1}:`, error);
          }
        }, retryDelays[i]);
      }
      
      console.log('StatusBarService: Light style applied successfully');
    } catch (error) {
      console.error('StatusBarService: Error setting light status bar style:', error);
    }
  }

  async setDarkStyle() {
    if (!this.isAndroid) {
      console.log('StatusBarService: Not on Android, skipping setDarkStyle');
      return;
    }
    
    try {
      console.log('StatusBarService: Setting dark style (light text)...');
      
      // First ensure status bar is visible and not overlaying
      await StatusBar.show();
      await StatusBar.setOverlaysWebView({ overlay: false });
      
      // Set background color first
      await StatusBar.setBackgroundColor({ color: '#1f2937' });
      console.log('StatusBarService: Status bar background color set to dark');
      
      // Wait a bit before setting style
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Set status bar style to light (for dark content - white icons)
      await StatusBar.setStyle({ style: 'light' });
      console.log('StatusBarService: Status bar style set to light');
      
      // Force the status bar to update by hiding and showing it
      setTimeout(async () => {
        try {
          await StatusBar.hide();
          await new Promise(resolve => setTimeout(resolve, 50));
          await StatusBar.show();
          await StatusBar.setStyle({ style: 'light' });
          await StatusBar.setBackgroundColor({ color: '#1f2937' });
          console.log('StatusBarService: Force refresh completed for dark style');
        } catch (error) {
          console.error('StatusBarService: Error in force refresh:', error);
        }
      }, 200);
      
      // Multiple retries with different delays
      const retryDelays = [500, 1000, 2000];
      
      for (let i = 0; i < retryDelays.length; i++) {
        setTimeout(async () => {
          try {
            console.log(`StatusBarService: Retry ${i + 1} - Setting dark style...`);
            await StatusBar.setStyle({ style: 'light' });
            await StatusBar.setBackgroundColor({ color: '#1f2937' });
            console.log(`StatusBarService: Retry ${i + 1} completed`);
          } catch (error) {
            console.error(`StatusBarService: Error in retry ${i + 1}:`, error);
          }
        }, retryDelays[i]);
      }
      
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
      
      // Hide and show status bar to force refresh
      await StatusBar.hide();
      await new Promise(resolve => setTimeout(resolve, 100));
      await StatusBar.show();
      
      // Set style again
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