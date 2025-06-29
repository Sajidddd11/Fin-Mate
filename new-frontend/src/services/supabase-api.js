import { apiClient } from "@/lib/api";

// Supabase-compatible API services for Fin-Mate

// Authentication Services (using your Express auth routes)
export const authAPI = {
  login: async (credentials) => {
    const response = await apiClient.post("/auth/login", credentials);
    if (response.token) {
      apiClient.setToken(response.token);
    }
    return response;
  },

  register: async (userData) => {
    const response = await apiClient.post("/auth/register", userData);
    if (response.token) {
      apiClient.setToken(response.token);
    }
    return response;
  },

  logout: async () => {
    await apiClient.post("/auth/logout");
    apiClient.setToken(null);
  },

  getCurrentUser: () => apiClient.get("/auth/user-profile"),
  updateProfile: (userData) => apiClient.put("/auth/user-profile", userData),
};

// Account Services
export const accountsAPI = {
  getAll: () => apiClient.get("/accounts"),
  getById: (id) => apiClient.get(`/accounts/${id}`),
  create: (accountData) => apiClient.post("/accounts", accountData),
  update: (id, accountData) => apiClient.put(`/accounts/${id}`, accountData),
  delete: (id) => apiClient.delete(`/accounts/${id}`),
  getBalance: (id) => apiClient.get(`/accounts/${id}/balance`),
  getTransactions: (id, params = {}) =>
    apiClient.get(`/accounts/${id}/transactions`, params),
  syncAccount: (id) => apiClient.post(`/accounts/${id}/sync`),
};

// Transaction Services
export const transactionsAPI = {
  getAll: (params = {}) => apiClient.get("/transactions", params),
  getById: (id) => apiClient.get(`/transactions/${id}`),
  create: (transactionData) => apiClient.post("/transactions", transactionData),
  update: (id, transactionData) =>
    apiClient.put(`/transactions/${id}`, transactionData),
  delete: (id) => apiClient.delete(`/transactions/${id}`),
  getAnalytics: (params = {}) =>
    apiClient.get("/transactions/analytics", params),
  getCategories: () => apiClient.get("/transactions/categories"),
  getTrends: (params = {}) => apiClient.get("/transactions/trends", params),
  bulkImport: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return apiClient.upload("/transactions/import", formData);
  },
  export: (params = {}) => apiClient.get("/transactions/export", params),
};

// Budget Services
export const budgetsAPI = {
  getAll: () => apiClient.get("/budgets"),
  getById: (id) => apiClient.get(`/budgets/${id}`),
  create: (budgetData) => apiClient.post("/budgets", budgetData),
  update: (id, budgetData) => apiClient.put(`/budgets/${id}`, budgetData),
  delete: (id) => apiClient.delete(`/budgets/${id}`),
  getProgress: (id) => apiClient.get(`/budgets/${id}/progress`),
  setAlerts: (id, alertConfig) =>
    apiClient.post(`/budgets/${id}/alerts`, alertConfig),
};

// Goals Services
export const goalsAPI = {
  getAll: () => apiClient.get("/goals"),
  getById: (id) => apiClient.get(`/goals/${id}`),
  create: (goalData) => apiClient.post("/goals", goalData),
  update: (id, goalData) => apiClient.put(`/goals/${id}`, goalData),
  delete: (id) => apiClient.delete(`/goals/${id}`),
  addContribution: (id, contributionData) =>
    apiClient.post(`/goals/${id}/contribution`, contributionData),
  getProjection: (id) => apiClient.get(`/goals/${id}/projection`),
};

// Dashboard Services
export const dashboardAPI = {
  getOverview: () => apiClient.get("/dashboard/overview"),
  getRecentTransactions: (limit = 10) =>
    apiClient.get(`/dashboard/recent-transactions?limit=${limit}`),
  getAccountSummary: () => apiClient.get("/dashboard/accounts-summary"),
  getBudgetSummary: () => apiClient.get("/dashboard/budget-summary"),
  getGoalsProgress: () => apiClient.get("/dashboard/goals-progress"),
};

// Notification Services
export const notificationsAPI = {
  getAll: () => apiClient.get("/notifications"),
  markAsRead: (id) => apiClient.post(`/notifications/${id}/read`),
  updatePreferences: (preferences) =>
    apiClient.put("/notifications/preferences", preferences),
  testNotification: () => apiClient.post("/notifications/test"),
};
