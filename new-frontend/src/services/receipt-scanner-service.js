import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem } from '@capacitor/filesystem';
import { apiClient } from '../lib/api';

// Import SendIntent directly
const SendIntent = window.Capacitor?.Plugins?.SendIntent;

/**
 * Compresses an image using canvas
 * @param {string} imageDataUrl - The image data URL to compress
 * @param {number} maxSizeMB - Maximum size in MB
 * @returns {Promise<string>} - Compressed image data URL
 */
const compressImage = (imageDataUrl, maxSizeMB = 1) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      // Calculate max dimensions to maintain aspect ratio
      let { width, height } = img;
      const MAX_WIDTH = 1200;
      const MAX_HEIGHT = 1200;
      
      if (width > MAX_WIDTH) {
        height = Math.round((height * MAX_WIDTH) / width);
        width = MAX_WIDTH;
      }
      
      if (height > MAX_HEIGHT) {
        width = Math.round((width * MAX_HEIGHT) / height);
        height = MAX_HEIGHT;
      }
      
      // Create canvas and draw resized image
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      
      // Get compressed data URL
      const quality = 0.7; // Adjust quality (0.7 = 70% quality)
      const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
      
      // Check if the image is still too large
      const sizeInMB = (compressedDataUrl.length * 0.75) / (1024 * 1024);
      if (sizeInMB > maxSizeMB) {
        // Try again with lower quality
        resolve(compressImage(compressedDataUrl, maxSizeMB));
      } else {
        resolve(compressedDataUrl);
      }
    };
    img.src = imageDataUrl;
  });
};

/**
 * Request notification permissions
 */
const requestNotificationPermissions = async () => {
  try {
    const { display } = await LocalNotifications.requestPermissions();
    return display === 'granted';
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    return false;
  }
};

/**
 * Initialize the receipt scanner service
 */
const initialize = async () => {
  // Check if the plugin is available
  if (!SendIntent) {
    console.warn('SendIntent plugin is not available');
    return;
  }
  
  // Request notification permissions
  await requestNotificationPermissions();
  
  // Add listener for shared images
  SendIntent.addListener('appSendActionIntent', handleSharedImage);
  
  // Check for shared images on app start
  checkForSharedImages();
  
  console.log('Receipt scanner service initialized');
};

/**
 * Handle a shared image from the intent
 * @param {Object} data - The intent data
 */
const handleSharedImage = async (data) => {
  try {
    console.log('Received shared intent:', data);
    
    // Check if we have a valid image URI
    const imageUri = data.extras['android.intent.extra.STREAM'];
    if (!imageUri) {
      console.warn('No image URI found in intent extras');
      return;
    }
    
    // Show initial notification
    await LocalNotifications.schedule({
      notifications: [{
        title: 'Processing Receipt',
        body: 'Your receipt is being scanned...',
        id: 1
      }]
    });
    
    // Read the image file
    const result = await Filesystem.readFile({ path: imageUri });
    const base64Data = result.data;
    
    // Compress the image
    const compressedImage = await compressImage(`data:image/jpeg;base64,${base64Data}`);
    const base64String = compressedImage.split(',')[1];
    
    // Send to backend for processing with autoCreate=true
    const response = await apiClient.post('/transactions/scan', { 
      imageBase64: base64String,
      autoCreate: true
    });
    
    console.log('Receipt scan response:', response);
    
    // Check if the response contains transaction data
    if (!response || !response.transaction) {
      console.error('Invalid response format:', response);
      throw new Error('Invalid response from server');
    }
    
    // Show success notification
    await LocalNotifications.schedule({
      notifications: [{
        title: response.autoCreated ? 'Transaction Created' : 'Receipt Processed',
        body: response.autoCreated 
          ? `Added transaction for ${response.transaction.description} - $${response.transaction.amount}`
          : `Receipt scanned: ${response.transaction.description} - $${response.transaction.amount}`,
        id: 2
      }]
    });
    
    // Finish the intent to prevent duplicate processing
    if (SendIntent && typeof SendIntent.finish === 'function') {
      await SendIntent.finish();
    }
  } catch (error) {
    console.error('Error processing shared image:', error);
    
    // Show error notification
    await LocalNotifications.schedule({
      notifications: [{
        title: 'Processing Failed',
        body: 'Could not process receipt. Please try again.',
        id: 3
      }]
    });
    
    // Finish the intent to prevent duplicate processing
    if (SendIntent && typeof SendIntent.finish === 'function') {
      await SendIntent.finish();
    }
  }
};

/**
 * Check for shared images on app start
 */
const checkForSharedImages = async () => {
  if (!SendIntent) return;
  
  try {
    const result = await SendIntent.getIntent();
    if (result && result.extras && result.extras['android.intent.extra.STREAM']) {
      handleSharedImage(result);
    }
  } catch (error) {
    console.error('Error checking for shared images:', error);
  }
};

export default {
  initialize,
  handleSharedImage,
  checkForSharedImages
}; 