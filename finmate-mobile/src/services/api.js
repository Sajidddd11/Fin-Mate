import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_CONFIG, STORAGE_KEYS } from '../config';

// Get API URL from config
const API_URL = API_CONFIG.BASE_URL;

console.log('Using API URL:', API_URL);

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: API_CONFIG.HEADERS,
  timeout: API_CONFIG.TIMEOUT,
});

// Add a request interceptor to add the auth token to requests
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem(STORAGE_KEYS.TOKEN);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting token from AsyncStorage:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    if (error.response) {
      // The request was made and the server responded with a status code
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    } else if (error.request) {
      // The request was made but no response was received
      console.error('No response received:', error.request);
    } else {
      // Something happened in setting up the request
      console.error('Error setting up request:', error.message);
    }
    return Promise.reject(error);
  }
);

// Authentication service
export const authService = {
  register: async (name, email, password) => {
    try {
      console.log('Registering user:', email);
      const response = await api.post('/auth/register', { name, email, password });
      console.log('Register response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  },
  
  login: async (email, password) => {
    try {
      console.log('Logging in user:', email);
      const response = await api.post('/auth/login', { email, password });
      console.log('Login response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },
};

// Account service
export const accountService = {
  getAccounts: async () => {
    try {
      const response = await api.get('/accounts');
      return response.data;
    } catch (error) {
      console.error('Error getting accounts:', error);
      throw error;
    }
  },
  
  getAccount: async (id) => {
    try {
      const response = await api.get(`/accounts/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error getting account ${id}:`, error);
      throw error;
    }
  },
  
  createAccount: async (accountData) => {
    try {
      const response = await api.post('/accounts', accountData);
      return response.data;
    } catch (error) {
      console.error('Error creating account:', error);
      throw error;
    }
  },
  
  updateAccount: async (id, accountData) => {
    try {
      const response = await api.put(`/accounts/${id}`, accountData);
      return response.data;
    } catch (error) {
      console.error(`Error updating account ${id}:`, error);
      throw error;
    }
  },
  
  deleteAccount: async (id) => {
    try {
      const response = await api.delete(`/accounts/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting account ${id}:`, error);
      throw error;
    }
  },

  regenerateApiKey: async (id) => {
    try {
      const response = await api.post(`/accounts/${id}/regenerate-api-key`);
      return response.data;
    } catch (error) {
      console.error(`Error regenerating API key for account ${id}:`, error);
      throw error;
    }
  },
};

// Transaction service
export const transactionService = {
  getTransactions: async () => {
    try {
      const response = await api.get('/transactions');
      return response.data;
    } catch (error) {
      console.error('Error getting transactions:', error);
      throw error;
    }
  },
  
  getTransaction: async (id) => {
    try {
      const response = await api.get(`/transactions/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error getting transaction ${id}:`, error);
      throw error;
    }
  },
  
  createTransaction: async (transactionData) => {
    try {
      const response = await api.post('/transactions', transactionData);
      return response.data;
    } catch (error) {
      console.error('Error creating transaction:', error);
      throw error;
    }
  },
  
  deleteTransaction: async (id) => {
    try {
      const response = await api.delete(`/transactions/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting transaction ${id}:`, error);
      throw error;
    }
  },
  
  updateTransaction: async (id, transactionData) => {
    try {
      const response = await api.put(`/transactions/${id}`, transactionData);
      return response.data;
    } catch (error) {
      console.error(`Error updating transaction ${id}:`, error);
      throw error;
    }
  },
};

// Bank synchronization service
export const bankSyncService = {
  getBankFormats: async () => {
    try {
      const response = await api.get('/bank-sync/formats');
      return response.data;
    } catch (error) {
      console.error('Error getting bank formats:', error);
      throw error;
    }
  },
  
  processBankSms: async (apiKey, smsData) => {
    try {
      const response = await api.post(`/bank-sync/process/${apiKey}`, { sms: smsData });
      return response.data;
    } catch (error) {
      console.error('Error processing bank SMS:', error);
      throw error;
    }
  },

  getAccountByApiKey: async (apiKey) => {
    try {
      const response = await api.get(`/bank-sync/account/${apiKey}`);
      return response.data;
    } catch (error) {
      console.error(`Error getting account by API key:`, error);
      throw error;
    }
  },
};

export default api; 