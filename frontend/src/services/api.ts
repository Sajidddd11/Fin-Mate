import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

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
  register: async (name: string, email: string, password: string) => {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },
  
  login: async (email: string, password: string) => {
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
  
  getAccount: async (id: string) => {
    const response = await api.get(`/accounts/${id}`);
    return response.data;
  },
  
  createAccount: async (accountData: { name: string; type: string; initial_balance: number }) => {
    const response = await api.post('/accounts', accountData);
    return response.data;
  },
  
  updateAccount: async (id: string, accountData: { name?: string; type?: string }) => {
    const response = await api.put(`/accounts/${id}`, accountData);
    return response.data;
  },
  
  deleteAccount: async (id: string) => {
    const response = await api.delete(`/accounts/${id}`);
    return response.data;
  },
};

// Transaction service
export const transactionService = {
  getTransactions: async () => {
    const response = await api.get('/transactions');
    return response.data;
  },
  
  getTransaction: async (id: string) => {
    const response = await api.get(`/transactions/${id}`);
    return response.data;
  },
  
  createTransaction: async (transactionData: {
    type: 'income' | 'expense' | 'transfer';
    amount: number;
    description?: string;
    category?: string;
    date: string;
    from_account_id?: string;
    to_account_id?: string;
  }) => {
    const response = await api.post('/transactions', transactionData);
    return response.data;
  },
  
  deleteTransaction: async (id: string) => {
    const response = await api.delete(`/transactions/${id}`);
    return response.data;
  },
};

export default api; 