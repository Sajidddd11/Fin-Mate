import { StatusBar } from '@capacitor/status-bar';
import { Capacitor } from '@capacitor/core';

class StatusBarService {
  constructor() {
    this.isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  }

  async initialize() {
    if (!this.isAndroid) return;

    try {
      // Show the status bar
      await StatusBar.show();
      
      // Set status bar style to light (for dark content - white icons)
      await StatusBar.setStyle({ style: 'light' });
      
      // Set background color to match your app theme
      await StatusBar.setBackgroundColor({ color: '#1f2937' });
      
      // Ensure status bar doesn't overlay the webview
      await StatusBar.setOverlaysWebView({ overlay: false });
      
      console.log('Status bar initialized successfully');
    } catch (error) {
      console.error('Error initializing status bar:', error);
    }
  }

  async setLightStyle() {
    if (!this.isAndroid) return;
    
    try {
      await StatusBar.setStyle({ style: 'dark' });
      await StatusBar.setBackgroundColor({ color: '#ffffff' });
    } catch (error) {
      console.error('Error setting light status bar style:', error);
    }
  }

  async setDarkStyle() {
    if (!this.isAndroid) return;
    
    try {
      await StatusBar.setStyle({ style: 'light' });
      await StatusBar.setBackgroundColor({ color: '#121212' });
    } catch (error) {
      console.error('Error setting dark status bar style:', error);
    }
  }

  async hide() {
    if (!this.isAndroid) return;
    
    try {
      await StatusBar.hide();
    } catch (error) {
      console.error('Error hiding status bar:', error);
    }
  }

  async show() {
    if (!this.isAndroid) return;
    
    try {
      await StatusBar.show();
    } catch (error) {
      console.error('Error showing status bar:', error);
    }
  }
}

const statusBarService = new StatusBarService();
export default statusBarService; 