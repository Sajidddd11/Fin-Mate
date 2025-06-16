/**
 * Application Configuration
 * 
 * Centralizes all environment variables and configuration settings.
 * This makes it easier to change settings in one place and have those changes
 * reflected throughout the application.
 */

import { getExpoPublicEnv } from '../utils/env';

// API configuration
export const API_CONFIG = {
  // API base URL from environment variables with fallback
  BASE_URL: getExpoPublicEnv('API_URL', 'http://localhost:5000/api'),
  
  // Default request timeout in milliseconds
  TIMEOUT: 10000,
  
  // Default headers
  HEADERS: {
    'Content-Type': 'application/json',
  },
};

// Storage keys for AsyncStorage
export const STORAGE_KEYS = {
  USER: 'user',
  TOKEN: 'token',
  THEME: 'theme',
};

// Default app settings
export const APP_CONFIG = {
  DEFAULT_LANGUAGE: 'en',
  DEFAULT_THEME: 'light',
};

export default {
  API_CONFIG,
  STORAGE_KEYS,
  APP_CONFIG,
}; 