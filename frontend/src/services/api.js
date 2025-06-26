import axios from 'axios';

// Get API URL from environment or use default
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
  register: async (name, email, password) => {
    try {
      const response = await api.post('/auth/register', { name, email, password });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  login: async (email, password) => {
    try {
      console.log('Login attempt with:', { email });
      console.log('API URL:', API_URL);
      const response = await api.post('/auth/login', { email, password });
      console.log('Login response:', response.data);
      // Save token to localStorage
      localStorage.setItem('token', response.data.token);
      return response.data;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  },
  
  logout: () => {
    localStorage.removeItem('token');
  },
};

// Account service
export const accountService = {
  getAccounts: async () => {
    try {
      const response = await api.get('/accounts');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getAccount: async (id) => {
    try {
      const response = await api.get(`/accounts/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  createAccount: async (accountData) => {
    try {
      const response = await api.post('/accounts', accountData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updateAccount: async (id, accountData) => {
    try {
      const response = await api.put(`/accounts/${id}`, accountData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  deleteAccount: async (id) => {
    try {
      const response = await api.delete(`/accounts/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  regenerateApiKey: async (id) => {
    const response = await api.post(`/accounts/${id}/regenerate-api-key`);
    return response.data;
  },
};

// Transaction service
export const transactionService = {
  getTransactions: async () => {
    try {
      const response = await api.get('/transactions');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getTransaction: async (id) => {
    try {
      const response = await api.get(`/transactions/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  createTransaction: async (transactionData) => {
    try {
      const response = await api.post('/transactions', transactionData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updateTransaction: async (id, transactionData) => {
    try {
      const response = await api.put(`/transactions/${id}`, transactionData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  deleteTransaction: async (id) => {
    try {
      const response = await api.delete(`/transactions/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// House management service
export const houseService = {
  getHouses: async () => {
    try {
      const response = await api.get('/houses');
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  getHouse: async (id) => {
    try {
      const response = await api.get(`/houses/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  createHouse: async (houseData) => {
    try {
      const response = await api.post('/houses', houseData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updateHouse: async (id, houseData) => {
    try {
      const response = await api.put(`/houses/${id}`, houseData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  deleteHouse: async (id) => {
    try {
      const response = await api.delete(`/houses/${id}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  inviteMember: async (houseId, email) => {
    try {
      const response = await api.post(`/houses/${houseId}/invite`, { email });
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updateMember: async (houseId, memberId, memberData) => {
    try {
      const response = await api.put(`/houses/${houseId}/members/${memberId}`, memberData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  removeMember: async (houseId, memberId) => {
    try {
      const response = await api.delete(`/houses/${houseId}/members/${memberId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
  
  updateSettings: async (houseId, settingsData) => {
    try {
      const response = await api.put(`/houses/${houseId}/settings`, settingsData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },
};

// House Expense Service
export const houseExpenseService = {
  getExpenses: async (houseId) => {
    const response = await api.get(`/house-expenses/${houseId}`);
    return response.data;
  },
  
  createExpense: async (houseId, expenseData) => {
    const response = await api.post(`/house-expenses/${houseId}`, expenseData);
    return response.data;
  },
  
  approveExpense: async (houseId, expenseId) => {
    const response = await api.post(`/house-expenses/${houseId}/expense/${expenseId}/approve`);
    return response.data;
  },
  
  deleteExpense: async (houseId, expenseId) => {
    const response = await api.delete(`/house-expenses/${houseId}/expense/${expenseId}`);
    return response.data;
  }
};

// Meal Attendance Service
export const mealAttendanceService = {
  getAttendanceByDate: async (houseId, date) => {
    try {
      const response = await api.get(`/meal-attendance/${houseId}?start_date=${date}&end_date=${date}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching meal attendance:', error);
      throw error;
    }
  },
  
  createAttendance: async (houseId, attendanceData) => {
    try {
      const { attendance_date, ...otherData } = attendanceData;
      // Rename attendance_date to meal_date to match backend API
      const payload = {
        ...otherData,
        meal_date: attendance_date
      };
      
      const response = await api.post(`/meal-attendance/${houseId}`, payload);
      return response.data;
    } catch (error) {
      console.error('Error creating meal attendance:', error);
      throw error;
    }
  },
  
  updateAttendance: async (houseId, attendanceData) => {
    console.log('Updating attendance with data:', attendanceData);
    try {
      const response = await api.post(`/meal-attendance/${houseId}`, attendanceData);
      console.log('Update attendance response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error updating attendance:', error.response?.data || error.message);
      throw error;
    }
  }
};

// Balance Service
export const balanceService = {
  getBalances: async (houseId, forceRecalculate = false) => {
    // Add cache-busting timestamp and optional recalculation parameter
    const url = `/balance-transactions/${houseId}/summary?t=${Date.now()}${forceRecalculate ? '&forceRecalculate=true' : ''}`;
    const response = await api.get(url);
    return response.data;
  },
  
  getTransactions: async (houseId) => {
    const response = await api.get(`/balance-transactions/${houseId}`);
    return response.data;
  },
  
  // New methods for income, expense, and transfer
  addIncome: async (houseId, incomeData) => {
    const response = await api.post(`/balance-transactions/${houseId}/income`, incomeData);
    return response.data;
  },
  
  addExpense: async (houseId, expenseData) => {
    const response = await api.post(`/balance-transactions/${houseId}/expense`, expenseData);
    return response.data;
  },
  
  transferAmount: async (houseId, transferData) => {
    const response = await api.post(`/balance-transactions/${houseId}/transfer`, transferData);
    return response.data;
  },
  
  // Legacy methods - can be deprecated once UI is updated
  createPayment: async (houseId, paymentData) => {
    const response = await api.post(`/balance-transactions/${houseId}/payment`, paymentData);
    return response.data;
  },
  
  adjustBalance: async (houseId, adjustmentData) => {
    const response = await api.post(`/balance-transactions/${houseId}/adjustment`, adjustmentData);
    return response.data;
  },

  recalculateBalances: async (houseId) => {
    const response = await api.post(`/balance-transactions/${houseId}/recalculate`);
    return response.data;
  }
};

export default api; 