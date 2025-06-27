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
    console.log(`API Request to ${config.url}`, { hasToken: !!token });
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      console.warn('No token found in localStorage for request:', config.url);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add a response interceptor to handle token expiration and auth issues
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle token expiration or authentication issues
    if (error.response && error.response.status === 401) {
      console.error('Authentication error:', error);
      // Clear token and user data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      
      // Only redirect to login if not already on login page
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    
    // Add request URL to error object for better debugging
    if (error.response && error.config) {
      error.response.config = error.config;
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const login = (credentials) => api.post('/auth/login', credentials);
export const register = (userData) => api.post('/auth/register', userData);
export const getProfile = () => api.get('/auth/profile');
export const updateProfile = (userData) => api.put('/auth/profile', userData);

// Accounts API
export const getAccounts = () => api.get('/accounts');
export const createAccount = (accountData) => api.post('/accounts', accountData);
export const updateAccount = (id, accountData) => api.put(`/accounts/${id}`, accountData);
export const deleteAccount = (id) => api.delete(`/accounts/${id}`);

// Transactions API
export const getTransactions = (params) => api.get('/transactions', { params });
export const createTransaction = (transactionData) => api.post('/transactions', transactionData);
export const updateTransaction = (id, transactionData) => api.put(`/transactions/${id}`, transactionData);
export const deleteTransaction = (id) => api.delete(`/transactions/${id}`);

// Houses API
export const getHouses = () => api.get('/houses');
export const getHouseById = (id) => api.get(`/houses/${id}`);
export const createHouse = (houseData) => api.post('/houses', houseData);
export const updateHouse = (id, houseData) => api.put(`/houses/${id}`, houseData);
export const deleteHouse = (id) => api.delete(`/houses/${id}`);
export const getHouseMembers = (id) => api.get(`/houses/${id}/members`);
export const addHouseMember = (id, memberData) => api.post(`/houses/${id}/members`, memberData);
export const removeHouseMember = (houseId, memberId) => api.delete(`/houses/${houseId}/member/${memberId}`);
export const updateHouseMember = (houseId, memberId, memberData) => api.put(`/houses/${houseId}/member/${memberId}`, memberData);

// House Expenses API (Legacy)
export const getHouseExpenses = (houseId, params) => api.get(`/house-expenses/${houseId}`, { params });
export const createHouseExpense = (houseId, expenseData) => api.post(`/house-expenses/${houseId}`, expenseData);
export const updateHouseExpense = (houseId, expenseId, expenseData) => api.put(`/house-expenses/${houseId}/expense/${expenseId}`, expenseData);
export const deleteHouseExpense = (houseId, expenseId) => api.delete(`/house-expenses/${houseId}/expense/${expenseId}`);
export const approveHouseExpense = (houseId, expenseId) => api.put(`/house-expenses/${houseId}/expense/${expenseId}/approve`);
export const getHouseBalance = (houseId) => api.get(`/house-expenses/${houseId}/balance`);
export const recalculateHouseBalance = (houseId) => api.post(`/house-expenses/${houseId}/recalculate`);

// Expense Transactions API (New Ledger-Based System)
export const getExpenseTransactions = (houseId) => api.get(`/expense-transactions/${houseId}`);
export const createExpenseTransaction = (houseId, expenseData) => api.post(`/expense-transactions/${houseId}`, expenseData);
export const updateExpenseTransaction = (houseId, expenseId, expenseData) => api.put(`/expense-transactions/${houseId}/transaction/${expenseId}`, expenseData);
export const deleteExpenseTransaction = (houseId, expenseId) => api.delete(`/expense-transactions/${houseId}/transaction/${expenseId}`);
export const getExpenseSummary = (houseId) => api.get(`/expense-transactions/${houseId}/summary`);
export const recordSettlement = (houseId, settlementData) => api.post(`/expense-transactions/${houseId}/settlement`, settlementData);

// Meal Attendance API
export const getUserMealAttendance = (houseId, year, month) => api.get(`/meal-attendance/${houseId}/user/${year}/${month}`);
export const getHouseMealAttendance = (houseId, year, month) => api.get(`/meal-attendance/${houseId}/${year}/${month}`);
export const updateMealAttendance = (houseId, date, attendanceData) => api.post(`/meal-attendance/${houseId}/${date}`, attendanceData);
export const bulkUpdateMealAttendance = (houseId, attendanceData) => api.post(`/meal-attendance/${houseId}/bulk`, attendanceData);
export const deleteMealAttendance = (houseId, date) => api.delete(`/meal-attendance/${houseId}/${date}`);
export const getMealAttendanceSummary = (houseId, year, month) => api.get(`/meal-attendance/${houseId}/${year}/${month}/summary`);

// Balance Transactions API
export const getBalanceTransactions = (houseId) => api.get(`/balance-transactions/${houseId}`);
export const createBalanceTransaction = (houseId, transactionData) => api.post(`/balance-transactions/${houseId}`, transactionData);

// Bank Sync API
export const syncBankTransactions = (accountId) => api.post(`/bank-sync/${accountId}`);
export const getBankSyncStatus = (accountId) => api.get(`/bank-sync/${accountId}/status`);

// Compatibility service objects for backward compatibility
export const authService = {
  register: async (name, email, password) => {
    const response = await register({ name, email, password });
    return response.data;
  },
  login: async (email, password) => {
    const response = await login({ email, password });
    localStorage.setItem('token', response.data.token);
    return response.data;
  },
  logout: () => {
    localStorage.removeItem('token');
  }
};

export const accountService = {
  getAccounts: async () => {
    const response = await getAccounts();
    return response.data;
  },
  getAccount: async (id) => {
    const response = await api.get(`/accounts/${id}`);
    return response.data;
  },
  createAccount: async (accountData) => {
    const response = await createAccount(accountData);
    return response.data;
  },
  updateAccount: async (id, accountData) => {
    const response = await updateAccount(id, accountData);
    return response.data;
  },
  deleteAccount: async (id) => {
    const response = await deleteAccount(id);
    return response.data;
  },
  regenerateApiKey: async (id) => {
    const response = await api.post(`/accounts/${id}/regenerate-api-key`);
    return response.data;
  }
};

export const transactionService = {
  getTransactions: async (params) => {
    const response = await getTransactions(params);
    return response.data;
  },
  getTransaction: async (id) => {
    const response = await api.get(`/transactions/${id}`);
    return response.data;
  },
  createTransaction: async (transactionData) => {
    const response = await createTransaction(transactionData);
    return response.data;
  },
  updateTransaction: async (id, transactionData) => {
    const response = await updateTransaction(id, transactionData);
    return response.data;
  },
  deleteTransaction: async (id) => {
    const response = await deleteTransaction(id);
    return response.data;
  }
};

export const houseService = {
  getHouses: async () => {
    const response = await getHouses();
    return response.data;
  },
  getHouse: async (id) => {
    const response = await getHouseById(id);
    return response.data;
  },
  createHouse: async (houseData) => {
    const response = await createHouse(houseData);
    return response.data;
  },
  updateHouse: async (id, houseData) => {
    const response = await updateHouse(id, houseData);
    return response.data;
  },
  deleteHouse: async (id) => {
    const response = await deleteHouse(id);
    return response.data;
  },
  inviteMember: async (houseId, email) => {
    const response = await api.post(`/houses/${houseId}/invite`, { email });
    return response.data;
  },
  updateMember: async (houseId, memberId, memberData) => {
    const response = await updateHouseMember(houseId, memberId, memberData);
    return response.data;
  },
  removeMember: async (houseId, memberId) => {
    const response = await removeHouseMember(houseId, memberId);
    return response.data;
  },
  updateSettings: async (houseId, settingsData) => {
    const response = await updateHouse(houseId, settingsData);
    return response.data;
  }
};

export const houseExpenseService = {
  getExpenses: async (houseId, params) => {
    const response = await getHouseExpenses(houseId, params);
    return response.data;
  },
  createExpense: async (houseId, expenseData) => {
    const response = await createHouseExpense(houseId, expenseData);
    return response.data;
  },
  approveExpense: async (houseId, expenseId) => {
    const response = await approveHouseExpense(houseId, expenseId);
    return response.data;
  },
  deleteExpense: async (houseId, expenseId) => {
    const response = await deleteHouseExpense(houseId, expenseId);
    return response.data;
  },
  getHouseBalance: async (houseId) => {
    const response = await getHouseBalance(houseId);
    return response.data;
  },
  recalculateHouseBalance: async (houseId) => {
    const response = await recalculateHouseBalance(houseId);
    return response.data;
  }
};

export const mealAttendanceService = {
  getAttendanceByDate: async (houseId, date) => {
    const response = await api.get(`/meal-attendance/${houseId}?start_date=${date}&end_date=${date}`);
    return response.data;
  },
  createAttendance: async (houseId, attendanceData) => {
    const { attendance_date, ...otherData } = attendanceData;
    // Rename attendance_date to meal_date to match backend API
    const payload = {
      ...otherData,
      meal_date: attendance_date
    };
    
    const response = await api.post(`/meal-attendance/${houseId}`, payload);
    return response.data;
  },
  updateAttendance: async (houseId, attendanceData) => {
    const response = await api.post(`/meal-attendance/${houseId}`, attendanceData);
    return response.data;
  }
};

export const balanceService = {
  getBalances: async (houseId, forceRecalculate = false) => {
    // Add cache-busting timestamp and optional recalculation parameter
    const url = `/balance-transactions/${houseId}/summary?t=${Date.now()}${forceRecalculate ? '&forceRecalculate=true' : ''}`;
    const response = await api.get(url);
    return response.data;
  },
  
  getTransactions: async (houseId) => {
    const response = await getBalanceTransactions(houseId);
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

export const expenseTransactionService = {
  getExpenseTransactions: async (houseId) => {
    const response = await getExpenseTransactions(houseId);
    return response.data;
  },
  createExpenseTransaction: async (houseId, expenseData) => {
    const response = await createExpenseTransaction(houseId, expenseData);
    return response.data;
  },
  updateExpenseTransaction: async (houseId, expenseId, expenseData) => {
    const response = await updateExpenseTransaction(houseId, expenseId, expenseData);
    return response.data;
  },
  deleteExpenseTransaction: async (houseId, expenseId) => {
    const response = await deleteExpenseTransaction(houseId, expenseId);
    return response.data;
  },
  getExpenseSummary: async (houseId) => {
    const response = await getExpenseSummary(houseId);
    return response.data;
  },
  recordSettlement: async (houseId, settlementData) => {
    const response = await recordSettlement(houseId, settlementData);
    return response.data;
  }
};

export default api;