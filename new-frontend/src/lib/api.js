// API Configuration for Fin-Mate Backend Integration

// Detect if running on Android
const isAndroid = () => {
  return window.Capacitor && window.Capacitor.isNativePlatform() && window.Capacitor.getPlatform() === 'android';
};

// Use different URLs for Android vs Web
const getApiBaseUrl = () => {
  // Check for environment variable first
  if (import.meta.env.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL;
  }
  
  // Use localhost for development
  return "http://localhost:5000/api";
};

const API_BASE_URL = getApiBaseUrl();

// API Client Configuration
class ApiClient {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = null;
    this.originalUserId = null; // Store original user ID during temp user operations
    this.maxRetries = 2; // Maximum number of retries for failed requests
  }

  // Set authentication token
  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem("fin_mate_token", token);
    } else {
      localStorage.removeItem("fin_mate_token");
    }
  }

  // Get stored token
  getToken() {
    if (!this.token) {
      this.token = localStorage.getItem("fin_mate_token");
    }
    return this.token;
  }

  // Get current user ID from token
  getUserId() {
    const token = this.getToken();
    if (!token) return null;
    
    try {
      // Extract payload from JWT token
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(window.atob(base64));
      
      // Return user ID from token payload
      return payload.id || payload.sub || null;
    } catch (error) {
      console.error('Error extracting user ID from token:', error);
      return null;
    }
  }
  
  // Temporarily set a different user ID for a specific request (useful for transfers)
  setTempUserId(userId) {
    // Store the original user ID
    this.originalUserId = this.getUserId();
    
    // Create a fake token with the new user ID
    // This is just for internal tracking, not a real JWT
    const fakePayload = {
      id: userId,
      temp: true
    };
    
    // Store the original token
    this._originalToken = this.getToken();
    
    // Set a temporary token with the new user ID
    const fakeToken = `temp.${btoa(JSON.stringify(fakePayload))}.temp`;
    this.token = fakeToken;
  }
  
  // Restore the original user ID after a temporary operation
  restoreTempUserId() {
    // Restore the original token
    if (this._originalToken) {
      this.token = this._originalToken;
      this._originalToken = null;
    }
    this.originalUserId = null;
  }

  // Delay helper for retries
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Generic request method with retry logic
  async request(endpoint, options = {}, retryCount = 0) {
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getToken();

    // Debug logging for Android
    console.log('=== API REQUEST DEBUG ===');
    console.log('Base URL:', this.baseURL);
    console.log('Full URL:', url);
    console.log('Platform:', window.Capacitor ? 'Android' : 'Web');
    console.log('Token exists:', !!token);

    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    // Add authentication header if token exists
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    try {
      console.log(`Making ${options.method || 'GET'} request to: ${url}`);
      console.log('Request config:', config);
      const response = await fetch(url, config);

      // Handle unauthorized requests
      if (response.status === 401) {
        this.setToken(null);
        window.location.href = "/auth";
        throw new Error("Unauthorized - Please login again");
      }

      // Parse response data
      let data;
      const contentType = response.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await response.json().catch(() => ({}));
      } else {
        data = await response.text().catch(() => "");
      }

      console.log(`Response from ${url}:`, data);

      // Handle other HTTP errors
      if (!response.ok) {
        // Check for specific error messages that indicate service instability
        if (data.errMsg && data.errMsg.includes("Service is currently unstable")) {
          if (retryCount < this.maxRetries) {
            console.log(`Retrying request to ${endpoint} (attempt ${retryCount + 1})`);
            await this.delay(1000 * (retryCount + 1)); // Exponential backoff
            return this.request(endpoint, options, retryCount + 1);
          }
        }
        
        throw new Error(
          data.message || data.errMsg || `HTTP error! status: ${response.status}`,
        );
      }

      return data;
    } catch (error) {
      console.error("API Request failed:", error);
      console.error("Error details:", {
        name: error.name,
        message: error.message,
        stack: error.stack,
        platform: isAndroid() ? 'Android' : 'Web'
      });
      
      // Android-specific error handling
      if (isAndroid()) {
        console.log('Android-specific error handling...');
        if (error.message.includes('Network request failed') || 
            error.message.includes('Failed to fetch') ||
            error.message.includes('net::ERR_')) {
          console.error('Android network error detected');
        }
      }
      
      // Retry on network errors
      if (error.name === 'TypeError' && error.message.includes('Failed to fetch') && retryCount < this.maxRetries) {
        console.log(`Network error, retrying request to ${endpoint} (attempt ${retryCount + 1})`);
        await this.delay(1000 * (retryCount + 1));
        return this.request(endpoint, options, retryCount + 1);
      }
      
      throw error;
    }
  }

  // HTTP Methods
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(url, { method: "GET" });
  }

  async post(endpoint, data) {
    return this.request(endpoint, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async put(endpoint, data) {
    return this.request(endpoint, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async patch(endpoint, data) {
    return this.request(endpoint, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async delete(endpoint) {
    return this.request(endpoint, { method: "DELETE" });
  }

  // File upload method
  async upload(endpoint, formData) {
    const token = this.getToken();
    const config = {
      method: "POST",
      body: formData,
    };

    if (token) {
      config.headers = { Authorization: `Bearer ${token}` };
    }

    const response = await fetch(`${this.baseURL}${endpoint}`, config);

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    return await response.json();
  }
}

// Export singleton instance
export const apiClient = new ApiClient();

// Export base URL for other uses
export { API_BASE_URL };
