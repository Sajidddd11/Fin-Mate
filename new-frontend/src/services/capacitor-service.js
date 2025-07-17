import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import smsBroadcastService from './sms-broadcast-service';
import receiptScannerService from './receipt-scanner-service';

/**
 * Check if the app is running on a native platform (Android/iOS)
 * @returns {boolean} True if running on native platform
 */
export const isNative = () => {
  return Capacitor.isNativePlatform();
};

/**
 * Initialize Capacitor plugins and services
 */
export const initializeApp = async () => {
  try {
    // Hide splash screen
    await SplashScreen.hide();
    
    // Set status bar style for fullscreen
    if (Capacitor.getPlatform() === 'android') {
      StatusBar.setStyle({ style: Style.Dark });
      StatusBar.setBackgroundColor({ color: '#00000000' }); // Transparent
      StatusBar.setOverlaysWebView({ overlay: true });
    }
    
    // Initialize SMS broadcast service on Android
    if (Capacitor.getPlatform() === 'android') {
      await smsBroadcastService.initialize();
      console.log('SMS Broadcast service initialized');
      
      // Initialize receipt scanner service
      receiptScannerService.initialize();
    }
    
    console.log('Capacitor initialized successfully');
  } catch (error) {
    console.error('Error initializing Capacitor:', error);
  }
};

// Camera functionality
export const takePicture = async () => {
  if (!isNative()) {
    // Fallback for web
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (event) => {
        const file = event.target.files[0];
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.readAsDataURL(file);
      };
      input.click();
    });
  }
  
  try {
    const image = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera
    });
    
    return image.dataUrl;
  } catch (error) {
    console.error('Error taking picture:', error);
    return null;
  }
};

// Haptic feedback
export const vibrate = async (type = 'medium') => {
  if (!isNative()) return;
  
  try {
    switch (type) {
      case 'light':
        await Haptics.impact({ style: ImpactStyle.Light });
        break;
      case 'medium':
        await Haptics.impact({ style: ImpactStyle.Medium });
        break;
      case 'heavy':
        await Haptics.impact({ style: ImpactStyle.Heavy });
        break;
      case 'success':
        await Haptics.notification({ type: 'SUCCESS' });
        break;
      case 'warning':
        await Haptics.notification({ type: 'WARNING' });
        break;
      case 'error':
        await Haptics.notification({ type: 'ERROR' });
        break;
      default:
        await Haptics.impact({ style: ImpactStyle.Medium });
    }
  } catch (error) {
    console.error('Error with haptic feedback:', error);
  }
};

// Exit app
export const exitApp = () => {
  if (isNative()) {
    App.exitApp();
  }
};

export default {
  isNative,
  initializeApp,
  takePicture,
  vibrate,
  exitApp
}; 