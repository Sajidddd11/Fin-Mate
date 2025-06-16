/**
 * Environment Utilities
 * 
 * Helper functions for working with environment variables and configuration.
 */


/**
 * Check if the app is running in development mode
 */
export const isDevelopment = () => {
  return process.env.NODE_ENV === 'development';
};

/**
 * Check if the app is running in production mode
 */
export const isProduction = () => {
  return process.env.NODE_ENV === 'production';
};

/**
 * Get an environment variable with a default fallback value
 * 
 * @param {string} name - Environment variable name
 * @param {any} defaultValue - Default value to return if the environment variable is not set
 * @returns {string | any} - The environment variable value or the default value
 */
export const getEnv = (name, defaultValue = '') => {
  return process.env[name] || defaultValue;
};

/**
 * Get Expo public environment variable (prefixed with EXPO_PUBLIC_)
 * 
 * @param {string} name - Environment variable name without the EXPO_PUBLIC_ prefix
 * @param {any} defaultValue - Default value to return if the environment variable is not set
 * @returns {string | any} - The environment variable value or the default value
 */
export const getExpoPublicEnv = (name, defaultValue = '') => {
  const fullName = `EXPO_PUBLIC_${name}`;
  return getEnv(fullName, defaultValue);
};

/**
 * Safely log environment variables without exposing sensitive information
 * 
 * @param {boolean} maskValues - Whether to mask the values of environment variables
 */
export const logEnvironment = (maskValues = true) => {
  if (!isDevelopment()) {
    console.log('Environment logging is only available in development mode');
    return;
  }

  const envVars = {};
  
  // Get all EXPO_PUBLIC_ environment variables
  Object.keys(process.env).forEach(key => {
    if (key.startsWith('EXPO_PUBLIC_')) {
      envVars[key] = maskValues ? '[MASKED]' : process.env[key];
    }
  });
  
  console.log('Environment Variables:', envVars);
};

export default {
  isDevelopment,
  isProduction,
  getEnv,
  getExpoPublicEnv,
  logEnvironment,
}; 