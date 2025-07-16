import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { App } from '@capacitor/app';

// Helper to check if running on native platform
export const isNative = () => Capacitor.isNativePlatform();

// Initialize app when running on native
export const initializeApp = async () => {
  if (!isNative()) return;
  
  try {
    // Hide splash screen with fade animation
    await SplashScreen.hide({
      fadeOutDuration: 500
    });
    
    // Set status bar style based on theme
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    await StatusBar.setStyle({ style: prefersDark ? Style.Dark : Style.Light });
    
    // Make status bar transparent
    await StatusBar.setBackgroundColor({ color: '#00000000' });
    
    // Register back button handler
    App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        // Confirm exit app dialog
        if (confirm('Are you sure you want to exit the app?')) {
          App.exitApp();
        }
      }
    });
  } catch (error) {
    console.error('Error initializing Capacitor app:', error);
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