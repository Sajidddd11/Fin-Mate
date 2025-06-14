import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://192.168.10.125:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add a request interceptor to add the auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Authentication service
export const authService = {
  register: async (name, email, password) => {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },
  
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
};

// Account service
export const accountService = {
  getAccounts: async () => {
    const response = await api.get('/accounts');
    return response.data;
  },
  
  getAccount: async (id) => {
    const response = await api.get(`/accounts/${id}`);
    return response.data;
  },
  
  createAccount: async (accountData) => {
    const response = await api.post('/accounts', accountData);
    return response.data;
  },
  
  updateAccount: async (id, accountData) => {
    const response = await api.put(`/accounts/${id}`, accountData);
    return response.data;
  },
  
  deleteAccount: async (id) => {
    const response = await api.delete(`/accounts/${id}`);
    return response.data;
  },

  regenerateApiKey: async (id) => {
    const response = await api.post(`/accounts/${id}/regenerate-api-key`);
    return response.data;
  },
};

// Transaction service
export const transactionService = {
  getTransactions: async () => {
    const response = await api.get('/transactions');
    return response.data;
  },
  
  getTransaction: async (id) => {
    const response = await api.get(`/transactions/${id}`);
    return response.data;
  },
  
  createTransaction: async (transactionData) => {
    const response = await api.post('/transactions', transactionData);
    return response.data;
  },
  
  deleteTransaction: async (id) => {
    const response = await api.delete(`/transactions/${id}`);
    return response.data;
  },
  
  updateTransaction: async (id, transactionData) => {
    const response = await api.put(`/transactions/${id}`, transactionData);
    return response.data;
  },
};

// Bank synchronization service
export const bankSyncService = {
  getBankFormats: async () => {
    const response = await api.get('/bank-sync/formats');
    return response.data;
  },
  
  processBankSms: async (apiKey, smsData) => {
    const response = await api.post(`/bank-sync/process/${apiKey}`, { sms: smsData });
    return response.data;
  },

  getAccountByApiKey: async (apiKey) => {
    const response = await api.get(`/bank-sync/account/${apiKey}`);
    return response.data;
  },
};

export default api; 