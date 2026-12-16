import { apiClient } from "@/lib/api";

// Authentication Services
export const authAPI = {
  login: async (credentials) => {
    console.log("=== AUTH API LOGIN CALLED ===");
    console.log("Credentials received:", credentials);
    
    console.log("Using real API authentication");
    const response = await apiClient.post("/auth/login", credentials);
    if (response.token) {
      apiClient.setToken(response.token);
    }
    return {
      token: response.token,
      user: {
        id: response.id,
        email: response.email,
        name: response.name,
        firstName: response.name?.split(" ")[0] || "",
        lastName: response.name?.split(" ").slice(1).join(" ") || "",
        phoneNumber: response.phoneNumber,
        avatar_url: response.avatar_url, // Include avatar URL
      },
    };
  },

  register: async (userData) => {
    console.log("Using real API registration");
    // Ensure the userData has the format the backend expects
    const backendUserData = {
      email: userData.email,
      password: userData.password,
      name: userData.name || `${userData.firstName || ''} ${userData.lastName || ''}`.trim(),
      phoneNumber: userData.phoneNumber,
    };
    
    const response = await apiClient.post("/auth/register", backendUserData);

    if (response.token) {
      apiClient.setToken(response.token);
      return {
        token: response.token,
        user: {
          id: response.id,
          email: response.email,
          name: response.name,
          firstName: response.name?.split(" ")[0] || "",
          lastName: response.name?.split(" ").slice(1).join(" ") || "",
          phoneNumber: response.phoneNumber,
          avatar_url: response.avatar_url,
        },
        message: response.message,
      };
    }

    return {
      registrationData: response.registrationData,
      phoneNumber: response.phoneNumber,
      message: response.message
    };
  },

  verifyOTP: async (verificationData) => {
    console.log("Using real API OTP verification");
    try {
      let response;
      
      if (verificationData.isGoogleAuth) {
        // Complete Google registration with OTP
        response = await apiClient.post("/auth/google/complete-registration", {
          phoneNumber: verificationData.phoneNumber,
          otpCode: verificationData.otpCode,
          googleAuthData: verificationData.googleAuthData
        });
      } else {
        // Complete regular registration with OTP
        console.log("Verifying OTP with data:", {
          phoneNumber: verificationData.phoneNumber,
          otpCode: verificationData.otpCode,
          registrationData: verificationData.registrationData
        });
        
        response = await apiClient.post("/auth/verify-and-register", {
          phoneNumber: verificationData.phoneNumber,
          otpCode: verificationData.otpCode,
          registrationData: verificationData.registrationData
        });
      }

      console.log("OTP verification response:", response);

      // Check if the response contains an error message or is not successful
      if (response.success === false || 
          (response.message && (
            response.message.includes("Invalid") || 
            response.message.includes("failed") || 
            response.message.includes("expired")
          ))
      ) {
        throw new Error(response.message || "Verification failed. Please try again.");
      }

      if (response.token) {
        apiClient.setToken(response.token);
        
        return {
          token: response.token,
          user: {
            id: response.id,
            email: response.email,
            name: response.name,
            firstName: response.name?.split(" ")[0] || "",
            lastName: response.name?.split(" ").slice(1).join(" ") || "",
            phoneNumber: response.phoneNumber,
            avatar_url: response.avatar_url, // Include avatar URL
          },
        };
      } else {
        throw new Error("Verification failed. No token received from server.");
      }
    } catch (error) {
      console.error("OTP verification error in API:", error);
      throw error;
    }
  },

  resendOTP: async (resendData) => {
    if (resendData.isGoogleAuth) {
      // Resend OTP for Google auth
      return apiClient.post("/auth/google/phone-verification", {
        googleAuthData: resendData.googleAuthData,
        phoneNumber: resendData.phoneNumber
      });
    } else {
      // Resend OTP for regular registration
      return apiClient.post("/auth/register", {
        registrationData: resendData.registrationData,
        phoneNumber: resendData.phoneNumber,
        resendOTP: true
      });
    }
  },

  googleLogin: async () => {
    // Check if running in Capacitor (mobile app)
    const isMobileApp = window.Capacitor && window.Capacitor.isNativePlatform();
    
    // Redirect to the backend's Google authentication endpoint
    // Add source parameter to clearly identify the origin
    const sourceParam = isMobileApp ? '?source=app' : '?source=browser';
    window.location.href = `${apiClient.baseURL}/auth/google${sourceParam}`;
    
    // This function doesn't return anything as it redirects the browser
    return {};
  },

  handleAuthCallback: async (params) => {
    try {
      // Extract token and user info from URL params
      const { token, id, email, name, avatar } = params;
      
      if (!token || !id || !email) {
        throw new Error("Invalid authentication data");
      }
      
      // Set the token in the API client
      apiClient.setToken(token);
      
      // Create user object
      const user = {
        id,
        email,
        name: decodeURIComponent(name || ''),
        firstName: decodeURIComponent(name || '').split(" ")[0] || "",
        lastName: decodeURIComponent(name || '').split(" ").slice(1).join(" ") || "",
        avatar: avatar ? decodeURIComponent(avatar) : null, // Include Google profile picture
      };
      
      // Store user in localStorage
      localStorage.setItem("user", JSON.stringify(user));
      
      return { token, user };
    } catch (error) {
      console.error("Auth callback error:", error);
      throw error;
    }
  },

  logout: async () => {
    console.log("Using real API logout");
    // Clear token from local storage
    apiClient.setToken(null);
    return true;
  },

  getCurrentUser: async () => {
    // Since your backend doesn't have user-profile endpoint,
    // we'll return the stored user data from localStorage
    const token = apiClient.getToken();
    if (!token) return null;
    
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch (e) {
        console.error("Failed to parse stored user:", e);
        apiClient.setToken(null); // Clear invalid token
        return null;
      }
    }
    return null;
  },

  updateProfile: (userData) => {
    // Add this endpoint to your backend if needed
    return Promise.resolve(userData);
  },

  refreshToken: async () => {
    // The backend doesn't have a refresh token endpoint yet
    return { token: apiClient.getToken() };
  },
};

// Account Services
export const accountsAPI = {
  getAll: async () => {
    const accounts = await apiClient.get("/accounts");
    
    // Transform the data to match the format expected by the frontend
    return accounts.map(account => ({
      id: account.id,
      name: account.name,
      type: account.type,
      balance: parseFloat(account.balance || 0),
      initialBalance: parseFloat(account.initial_balance || 0),
      isBankAccount: account.is_bank_account || false,
      bankName: account.bank_name,
      accountNumber: account.account_number,
      cardNumber: account.card_number,
      apiKey: account.api_key,
      lastSyncAt: account.updated_at,
      status: "active"
    }));
  },

  getById: async (id) => {
    const account = await apiClient.get(`/accounts/${id}`);
    
    // Transform the data to match the format expected by the frontend
    return {
      id: account.id,
      name: account.name,
      type: account.type,
      balance: parseFloat(account.balance || 0),
      initialBalance: parseFloat(account.initial_balance || 0),
      isBankAccount: account.is_bank_account || false,
      bankName: account.bank_name,
      accountNumber: account.account_number,
      cardNumber: account.card_number,
      apiKey: account.api_key,
      lastSyncAt: account.updated_at,
      status: "active"
    };
  },

  create: (accountData) => {
    // Format the data to match the backend's expected structure
    const formattedData = {
      name: accountData.name,
      type: accountData.type,
      initial_balance: parseFloat(accountData.initialBalance || 0),
      is_bank_account: accountData.isBankAccount || false,
      bank_name: accountData.bankName || null,
      account_number: accountData.accountNumber || null,
      card_number: accountData.cardNumber || null
    };
    
    return apiClient.post("/accounts", formattedData);
  },

  update: (id, accountData) => {
    // Format the data to match the backend's expected structure
    const formattedData = {
      name: accountData.name,
      type: accountData.type,
      balance: parseFloat(accountData.balance || 0),
      is_bank_account: accountData.isBankAccount || false,
      bank_name: accountData.bankName || null,
      account_number: accountData.accountNumber || null,
      card_number: accountData.cardNumber || null
    };
    
    return apiClient.put(`/accounts/${id}`, formattedData);
  },

  delete: (id) => apiClient.delete(`/accounts/${id}`),

  // These endpoints might not exist in your backend yet
  getBalance: (id) => apiClient.get(`/accounts/${id}`).then(data => ({ balance: data.balance })),

  getTransactions: (id, params = {}) => 
    apiClient.get("/transactions", { ...params, accountId: id }),

  regenerateApiKey: (id) => apiClient.post(`/accounts/${id}/regenerate-api-key`),
};

// Transaction Services
export const transactionsAPI = {
  getAll: async (params = {}) => {
    try {
      const transactions = await apiClient.get("/transactions", params);
      
      // Transform the data to match the format expected by the frontend
      return transactions.map(transaction => ({
        id: transaction.id,
        description: transaction.description || '',
        amount: parseFloat(transaction.amount || 0),
        category: transaction.category || '',
        type: transaction.type || 'expense',
        date: transaction.date,
        fromAccountId: transaction.from_account_id,
        toAccountId: transaction.to_account_id,
        from_account: transaction.from_account,
        to_account: transaction.to_account,
        status: "completed"
      }));
    } catch (error) {
      console.error("Error fetching transactions:", error);
      return [];
    }
  },

  getById: async (id) => {
    try {
      const transaction = await apiClient.get(`/transactions/${id}`);
      
      // Transform the data to match the format expected by the frontend
      return {
        id: transaction.id,
        description: transaction.description || '',
        amount: parseFloat(transaction.amount || 0),
        category: transaction.category || '',
        type: transaction.type || 'expense',
        date: transaction.date,
        fromAccountId: transaction.from_account_id,
        toAccountId: transaction.to_account_id,
        from_account: transaction.from_account,
        to_account: transaction.to_account,
        status: "completed"
      };
    } catch (error) {
      console.error("Error fetching transaction:", error);
      throw error;
    }
  },

  create: (transactionData) => {
    // Format the data to match the backend's expected structure
    const formattedData = {
      type: transactionData.type, // income, expense, transfer
      amount: parseFloat(transactionData.amount),
      description: transactionData.description || '',
      category: transactionData.category || '',
      date: transactionData.date,
      from_account_id: transactionData.from_account_id || null,
      to_account_id: transactionData.to_account_id || null
    };
    
    return apiClient.post("/transactions", formattedData);
  },

  update: (id, transactionData) => {
    // Format the data to match the backend's expected structure
    const formattedData = {
      type: transactionData.type,
      amount: parseFloat(transactionData.amount),
      description: transactionData.description || '',
      category: transactionData.category || '',
      date: transactionData.date,
      from_account_id: transactionData.from_account_id || null,
      to_account_id: transactionData.to_account_id || null
    };
    
    return apiClient.put(`/transactions/${id}`, formattedData);
  },

  delete: (id) => apiClient.delete(`/transactions/${id}`),

  // These might not exist in your backend yet - mock implementations
  getAnalytics: (params = {}) => {
    console.log("Analytics endpoint not implemented in backend yet");
    return Promise.resolve({
      totalIncome: 5000,
      totalExpenses: 3000,
      netIncome: 2000,
      categories: [
        { name: "Food", amount: 800 },
        { name: "Housing", amount: 1200 },
        { name: "Transportation", amount: 400 },
        { name: "Entertainment", amount: 600 }
      ]
    });
  },

  getCategories: () => {
    // Return common transaction categories
    return Promise.resolve([
      // Income categories
      { type: 'income', value: 'salary', label: 'Salary' },
      { type: 'income', value: 'freelance', label: 'Freelance' },
      { type: 'income', value: 'investment', label: 'Investment' },
      { type: 'income', value: 'gift', label: 'Gift' },
      { type: 'income', value: 'other_income', label: 'Other Income' },
      
      // Expense categories
      { type: 'expense', value: 'food', label: 'Food & Dining' },
      { type: 'expense', value: 'shopping', label: 'Shopping' },
      { type: 'expense', value: 'housing', label: 'Housing' },
      { type: 'expense', value: 'transportation', label: 'Transportation' },
      { type: 'expense', value: 'utilities', label: 'Utilities' },
      { type: 'expense', value: 'entertainment', label: 'Entertainment' },
      { type: 'expense', value: 'healthcare', label: 'Healthcare' },
      { type: 'expense', value: 'education', label: 'Education' },
      { type: 'expense', value: 'personal', label: 'Personal' },
      { type: 'expense', value: 'other_expense', label: 'Other Expense' },
      
      // Transfer category
      { type: 'transfer', value: 'transfer', label: 'Transfer' },
    ]);
  },

  getTrends: (params = {}) => {
    console.log("Trends endpoint not implemented in backend yet");
    return Promise.resolve({
      labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
      income: [4200, 4500, 4800, 5000, 5200, 5000],
      expenses: [3000, 3200, 3100, 3400, 3000, 3200]
    });
  },

  bulkImport: (file) => {
    console.log("Import endpoint not implemented in backend yet");
    return Promise.resolve({ message: "Import functionality not available yet" });
  },

  export: (params = {}) => {
    console.log("Export endpoint not implemented in backend yet");
    return Promise.resolve({ message: "Export functionality not available yet" });
  },

  scanReceipt: async (imageBase64, autoCreate = false) => {
    try {
      const response = await apiClient.post("/transactions/scan", { imageBase64, autoCreate });
      return response;
    } catch (error) {
      console.error("Error scanning receipt:", error);
      throw error;
    }
  },
};

// Bank Sync Services
export const bankSyncAPI = {
  // Get all bank SMS formats
  getFormats: () => apiClient.get("/bank-sync/formats"),
  
  // Get all bank SMS senders
  getSenders: () => apiClient.get("/bank-sync/senders"),
  
  // Get SMS sender numbers for the user's bank accounts
  getUserBankSenders: () => apiClient.get("/bank-sync/user-bank-senders"),
  
  // Process SMS for mobile
  processSms: (accountId, sms) => apiClient.post("/bank-sync/process-mobile", { account_id: accountId, sms }),
  
  // Process SMS with API key
  processSmsWithApiKey: (apiKey, sms) => apiClient.post(`/bank-sync/process/${apiKey}`, { sms }),
  
  // Get sync status for an account
  getSyncStatus: (accountId) => apiClient.get(`/bank-sync/${accountId}/status`),
  
  // Sync transactions for an account
  syncTransactions: (accountId) => apiClient.post(`/bank-sync/${accountId}`),
  
  // Regenerate API key for an account
  regenerateApiKey: (accountId) => apiClient.post(`/accounts/${accountId}/regenerate-api-key`),
};

// Budget Services
export const budgetsAPI = {
  getAll: async () => {
    try {
      const budgets = await apiClient.get("/budgets");
      return budgets.map(budget => ({
        id: budget.id,
        name: budget.name,
        category: budget.category,
        amount: parseFloat(budget.amount || 0),
        spent: parseFloat(budget.spent || 0),
        period: budget.period || 'monthly',
        alert_threshold: budget.alert_threshold || 80,
        description: budget.description || '',
        created_at: budget.created_at,
        updated_at: budget.updated_at
      }));
    } catch (error) {
      console.error("Error fetching budgets:", error);
      return [];
    }
  },

  getById: async (id) => {
    try {
      const budget = await apiClient.get(`/budgets/${id}`);
      return {
        id: budget.id,
        name: budget.name,
        category: budget.category,
        amount: parseFloat(budget.amount || 0),
        spent: parseFloat(budget.spent || 0),
        period: budget.period || 'monthly',
        alert_threshold: budget.alert_threshold || 80,
        description: budget.description || '',
        created_at: budget.created_at,
        updated_at: budget.updated_at
      };
    } catch (error) {
      console.error(`Error fetching budget ${id}:`, error);
      throw error;
    }
  },

  create: async (budgetData) => {
    try {
      // Format the data to match the backend's expected structure
      const formattedData = {
        name: budgetData.name,
        category: budgetData.category,
        amount: parseFloat(budgetData.amount || 0),
        period: budgetData.period || 'monthly',
        alert_threshold: budgetData.alertThreshold || 80,
        description: budgetData.description || ''
      };
      
      const response = await apiClient.post("/budgets", formattedData);
      return response;
    } catch (error) {
      console.error("Error creating budget:", error);
      throw error;
    }
  },

  update: async (id, budgetData) => {
    try {
      // Format the data to match the backend's expected structure
      const formattedData = {
        name: budgetData.name,
        category: budgetData.category,
        amount: parseFloat(budgetData.amount || 0),
        period: budgetData.period || 'monthly',
        alert_threshold: budgetData.alertThreshold || 80,
        description: budgetData.description || ''
      };
      
      const response = await apiClient.put(`/budgets/${id}`, formattedData);
      return response;
    } catch (error) {
      console.error(`Error updating budget ${id}:`, error);
      throw error;
    }
  },

  delete: async (id) => {
    try {
      const response = await apiClient.delete(`/budgets/${id}`);
      return response;
    } catch (error) {
      console.error(`Error deleting budget ${id}:`, error);
      throw error;
    }
  },

  getProgress: async (id) => {
    try {
      const response = await apiClient.get(`/budgets/${id}/progress`);
      return response;
    } catch (error) {
      console.error(`Error fetching budget progress for ${id}:`, error);
      throw error;
    }
  },

  refreshAll: async () => {
    try {
      const response = await apiClient.post('/budgets/refresh');
      return response;
    } catch (error) {
      console.error('Error refreshing all budgets:', error);
      throw error;
    }
  }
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
  
  getAiSuggestions: () => apiClient.get("/goals/ai-suggestions"),
};

// Notification Services
export const notificationsAPI = {
  getAll: () => apiClient.get("/notifications"),

  markAsRead: (id) => apiClient.post(`/notifications/${id}/read`),

  updatePreferences: (preferences) =>
    apiClient.put("/notifications/preferences", preferences),

  testNotification: () => apiClient.post("/notifications/test"),
};

// Reports & Export Services
export const reportsAPI = {
  generate: (reportConfig) => apiClient.post("/reports/generate", reportConfig),

  export: (format, params = {}) =>
    apiClient.get(`/export/reports?format=${format}`, params),

  scheduleExport: (scheduleConfig) =>
    apiClient.post("/export/schedule", scheduleConfig),
};

// Dashboard Services
export const dashboardAPI = {
  getOverview: async () => {
    try {
      const allTransactions = await apiClient.get("/transactions");

      const now = new Date();
      const firstDayOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDayOfThisMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

      const firstDayOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

      const transactionsThisMonth = allTransactions.filter(tx => {
        const txDate = new Date(tx.date);
        return txDate >= firstDayOfThisMonth && txDate <= lastDayOfThisMonth;
      });
      const transactionsLastMonth = allTransactions.filter(tx => {
        const txDate = new Date(tx.date);
        return txDate >= firstDayOfLastMonth && txDate <= lastDayOfLastMonth;
      });

      // Calculate sums
      const getSums = (transactions) => {
        let income = 0, expenses = 0;
        transactions.forEach(tx => {
          if (tx.type === 'income') income += parseFloat(tx.amount || 0);
          else if (tx.type === 'expense') expenses += parseFloat(tx.amount || 0);
        });
        return { income, expenses };
      };

      const thisMonth = getSums(transactionsThisMonth);
      const lastMonth = getSums(transactionsLastMonth);

      console.log("Income this month:", thisMonth.income);
      console.log("Expenses this month:", thisMonth.expenses);
      console.log("Income last month:", lastMonth.income);
      console.log("Expenses last month:", lastMonth.expenses);

      function percentChange(current, previous) {
        if (previous === 0) return current === 0 ? "0%" : "+100%";
        const change = ((current - previous) / previous) * 100;
        return (change >= 0 ? "+" : "") + change.toFixed(1) + "%";
      }

      const incomeChange = percentChange(thisMonth.income, lastMonth.income);
      const expensesChange = percentChange(thisMonth.expenses, lastMonth.expenses);

      // For balance, you may want to compare total balances at the end of each month
      // For savings rate:
      const savingsRateThisMonth = thisMonth.income > 0
        ? ((thisMonth.income - thisMonth.expenses) / thisMonth.income) * 100
        : 0;
      const savingsRateLastMonth = lastMonth.income > 0
        ? ((lastMonth.income - lastMonth.expenses) / lastMonth.income) * 100
        : 0;
      const savingsRateChange = percentChange(savingsRateThisMonth, savingsRateLastMonth);

      const accounts = await apiClient.get("/accounts");
      const totalBalance = accounts.reduce((sum, account) => sum + parseFloat(account.balance || 0), 0);

      // Calculate balance change by comparing net income (income - expenses) between months
      const netIncomeThisMonth = thisMonth.income - thisMonth.expenses;
      const netIncomeLastMonth = lastMonth.income - lastMonth.expenses;
      
      // Calculate balance change percentage
      const balanceChange = percentChange(netIncomeThisMonth, netIncomeLastMonth);

      return {
        totalBalance,
        balanceChange,
        balanceChangeType: parseFloat(balanceChange) >= 0 ? "positive" : "negative",
        monthlyIncome: thisMonth.income,
        incomeChange,
        incomeChangeType: parseFloat(incomeChange) >= 0 ? "positive" : "negative",
        monthlyExpenses: thisMonth.expenses,
        expensesChange,
        expensesChangeType: parseFloat(expensesChange) >= 0 ? "positive" : "negative",
        savingsRate: savingsRateThisMonth.toFixed(1) + "%",
        savingsRateChange,
        savingsRateChangeType: parseFloat(savingsRateChange) >= 0 ? "positive" : "negative"
      };
    } catch (error) {
      console.error("Error fetching dashboard overview:", error);
      // fallback
      return {
        totalBalance: 0,
        monthlyIncome: 0,
        monthlyExpenses: 0,
        // ...
      };
    }
  },

  getRecentTransactions: async (limit = 10) => {
    try {
      const transactions = await apiClient.get("/transactions");
      
      // Sort by date (newest first) and limit
      return transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, limit)
        .map(transaction => ({
          id: transaction.id,
          description: transaction.description,
          amount: parseFloat(transaction.amount),
          type: transaction.type,
          category: {
            primary: transaction.category,
            secondary: null
          },
          date: transaction.date,
          status: "completed",
          accountId: transaction.from_account_id || transaction.to_account_id,
          accountName: transaction.from_account?.name || transaction.to_account?.name || "Unknown"
        }));
    } catch (error) {
      console.error("Error fetching recent transactions:", error);
      return [];
    }
  },

  getAccountSummary: async () => {
    try {
      const accounts = await apiClient.get("/accounts");
      
      // Group accounts by type
      const summary = {
        totalAccounts: accounts.length,
        totalBalance: accounts.reduce((sum, account) => sum + parseFloat(account.balance || 0), 0),
        byType: {}
      };
      
      // Count and sum by account type
      accounts.forEach(account => {
        const type = account.type || "other";
        if (!summary.byType[type]) {
          summary.byType[type] = {
            count: 0,
            balance: 0
          };
        }
        
        summary.byType[type].count++;
        summary.byType[type].balance += parseFloat(account.balance || 0);
      });
      
      return summary;
    } catch (error) {
      console.error("Error fetching account summary:", error);
      return {
        totalAccounts: 0,
        totalBalance: 0,
        byType: {}
      };
    }
  },

  // These endpoints don't exist in the backend yet
  getBudgetSummary: () => {
    return Promise.resolve({
      totalBudgets: 0,
      totalAllocated: 0,
      totalSpent: 0,
      budgets: []
    });
  },

  getGoalsProgress: () => {
    return Promise.resolve({
      totalGoals: 0,
      completedGoals: 0,
      onTrackGoals: 0,
      goals: []
    });
  },
};

// Analytics Services
export const analyticsAPI = {
  getSpendingBreakdown: (params = {}) =>
    apiClient.get("/analytics/spending-breakdown", params),

  getIncomeVsExpenses: (params = {}) =>
    apiClient.get("/analytics/income-vs-expenses", params),
};

// Houses Services
export const housesAPI = {
  getAll: async () => {
    const houses = await apiClient.get("/houses");
    return houses.map(house => ({
      id: house.id,
      name: house.name,
      address: house.address || '',
      members: house.members?.map(member => ({
        id: member.id,
        user_id: member.user_id,
        name: member.users?.name || 'Unknown User',
        email: member.users?.email || '',
        is_admin: member.is_admin || false
      })) || [],
      is_admin: house.members?.some(m => m.is_admin && m.user_id === apiClient.getUserId()) || false
    }));
  },

  getById: async (id) => {
    const house = await apiClient.get(`/houses/${id}`);
    return {
      id: house.id,
      name: house.name,
      address: house.address || '',
      members: house.members?.map(member => ({
        id: member.id,
        user_id: member.user_id,
        name: member.users?.name || 'Unknown User',
        email: member.users?.email || '',
        is_admin: member.is_admin || false
      })) || [],
      settings: house.settings || {},
      is_admin: house.members?.some(m => m.is_admin && m.user_id === apiClient.getUserId()) || false
    };
  },

  create: (houseData) => {
    return apiClient.post("/houses", houseData);
  },

  update: (id, houseData) => {
    return apiClient.put(`/houses/${id}`, houseData);
  },

  delete: (id) => {
    return apiClient.delete(`/houses/${id}`);
  },

  // Member management
  inviteMember: (houseId, email) => {
    return apiClient.post(`/houses/${houseId}/invite`, { email });
  },

  updateMember: (houseId, memberId, memberData) => {
    return apiClient.put(`/houses/${houseId}/member/${memberId}`, memberData);
  },

  removeMember: (houseId, memberId) => {
    return apiClient.delete(`/houses/${houseId}/member/${memberId}`);
  },

  // Settings
  updateSettings: (houseId, settingsData) => {
    return apiClient.put(`/houses/${houseId}/settings`, settingsData);
  }
};

// House Expenses Services
export const houseExpensesAPI = {
  getAll: async (houseId) => {
    const expenses = await apiClient.get(`/expense-transactions/${houseId}`);
    return expenses.map(expense => ({
      id: expense.id,
      amount: parseFloat(expense.amount || 0),
      description: expense.description || '',
      expense_date: expense.expense_date,
      is_meal: expense.is_meal || false,
      category: expense.category || '',
      created_by: expense.created_by,
      created_at: expense.created_at
    }));
  },

  create: (houseId, expenseData) => {
    return apiClient.post(`/expense-transactions/${houseId}`, expenseData);
  },

  update: (houseId, expenseId, expenseData) => {
    return apiClient.put(`/expense-transactions/${houseId}/transaction/${expenseId}`, expenseData);
  },

  delete: (houseId, expenseId) => {
    return apiClient.delete(`/expense-transactions/${houseId}/transaction/${expenseId}`);
  },

  getSummary: async (houseId) => {
    try {
      // Add timestamp to prevent caching issues
      const response = await apiClient.get(`/expense-transactions/${houseId}/summary?t=${Date.now()}`);
      console.log("Raw house expense summary:", response);
      
      // If the response is completely empty or invalid, return default values
      if (!response || typeof response !== 'object') {
        console.error("Invalid response format from API");
        return {
          member_balances: [],
          settlements: [],
          total_expenses: 0,
          total_contributions: 0,
          total_meal_expenses: 0,
          total_fixed_expenses: 0
        };
      }
      
      // Extract expense totals from the response
      const expenseTotals = response.expense_totals || {};
      const mealData = response.meal_data || {};
      
      // Process member balances to ensure we have all required fields
      const memberBalances = Array.isArray(response.member_balances) 
        ? response.member_balances.map(member => {
            // Calculate expenses from total_spent and contributions
            const totalSpent = parseFloat(member.total_spent || 0);
            const mealShare = parseFloat(member.meal_share || 0);
            const nonMealShare = parseFloat(member.non_meal_share || 0);
            
            return {
              user_id: member.user_id,
              name: member.name || 'Unknown',
              email: member.email || '',
              balance: parseFloat(member.balance || 0),
              expenses: totalSpent,
              contributions: totalSpent - parseFloat(member.balance || 0),
              meal_expenses: mealShare,
              fixed_expenses: nonMealShare,
              meal_units: parseFloat(member.meal_units || 0)
            };
          })
        : [];
      
      // Process settlements
      const settlements = Array.isArray(response.settlements)
        ? response.settlements.map(settlement => ({
            from_user_id: settlement.from,
            from_name: settlement.from_name || 'Unknown',
            to_user_id: settlement.to,
            to_name: settlement.to_name || 'Unknown',
            amount: parseFloat(settlement.amount || 0)
          }))
        : [];
      
      // Calculate totals from member data
      const totalSpent = memberBalances.reduce((sum, member) => sum + parseFloat(member.expenses || 0), 0);
      const totalContributions = memberBalances.reduce((sum, member) => sum + parseFloat(member.contributions || 0), 0);
      const totalMealExpenses = parseFloat(mealData.total_meal_expense || 0);
      const totalFixedExpenses = totalSpent - totalMealExpenses;
      
      // Create the summary object with all data
      const summaryObject = {
        member_balances: memberBalances,
        settlements: settlements,
        total_expenses: totalSpent,
        total_contributions: totalContributions,
        total_meal_expenses: totalMealExpenses,
        total_fixed_expenses: totalFixedExpenses,
        total_balance: parseFloat(response.total_balance || 0),
        expense_totals: expenseTotals,
        meal_data: mealData
      };
      
      console.log("Processed summary object:", summaryObject);
      return summaryObject;
    } catch (error) {
      console.error("Error fetching house expense summary:", error);
      // Return default values in case of error
      return {
        member_balances: [],
        settlements: [],
        total_expenses: 0,
        total_contributions: 0,
        total_meal_expenses: 0,
        total_fixed_expenses: 0,
        total_balance: 0,
        expense_totals: {},
        meal_data: {}
      };
    }
  }
};

// Meal Attendance Services
export const mealAttendanceAPI = {
  getUserAttendance: async (houseId, year, month) => {
    try {
      const response = await apiClient.get(`/meal-attendance/${houseId}/user/${year}/${month}`);
      
      // The backend returns an array of meal attendance records with meal_date field
      // We need to transform this to match what the frontend expects
      if (Array.isArray(response)) {
        console.log("Raw user attendance data:", response);
        return response.map(record => {
          // Ensure we have a valid date string
          const mealDate = record.meal_date || "";
          
          return {
            id: record.id, // Keep the ID for reference
            date: mealDate,
            meal_date: mealDate, // Keep original for compatibility
            breakfast: record.breakfast || false,
            lunch: record.lunch || false,
            dinner: record.dinner || false
          };
        });
      } 
      
      // If the response is an object with attendance data
      if (response && typeof response === 'object') {
        console.log("Raw user attendance data (object format):", response);
        // Check if there's a nested attendance array for the current user
        const currentUserId = apiClient.getUserId();
        if (response.attendance && Array.isArray(response.attendance)) {
          const userAttendance = response.attendance.find(u => u.user_id === currentUserId);
          if (userAttendance && userAttendance.attendance && Array.isArray(userAttendance.attendance)) {
            // Format the attendance records properly
            return userAttendance.attendance.map(record => {
              // Ensure we have a valid date string
              const mealDate = record.meal_date || "";
              
              return {
                id: record.id, // Keep the ID for reference
                date: mealDate,
                meal_date: mealDate, // Keep original for compatibility
                breakfast: record.breakfast || false,
                lunch: record.lunch || false,
                dinner: record.dinner || false
              };
            });
          }
        }
      }
      
      // Default to empty array if no valid data found
      console.log("No valid user attendance data found, returning empty array");
      return [];
    } catch (error) {
      console.error("Error fetching user meal attendance:", error);
      return [];
    }
  },

  getHouseAttendance: async (houseId, year, month) => {
    try {
      const response = await apiClient.get(`/meal-attendance/${houseId}/${year}/${month}`);
      console.log("Raw house attendance data:", response);
      
      // Check if response is valid
      if (!response || typeof response !== 'object') {
        return [];
      }
      
      // Extract attendance array from response
      if (response.attendance && Array.isArray(response.attendance)) {
        // Process attendance data to include counts
        return response.attendance.map(member => ({
          user_id: member.user_id,
          name: member.name || 'Unknown',
          breakfast_count: member.summary?.breakfast_count || 0,
          lunch_count: member.summary?.lunch_count || 0,
          dinner_count: member.summary?.dinner_count || 0,
          total_count: (member.summary?.breakfast_count || 0) + 
                      (member.summary?.lunch_count || 0) + 
                      (member.summary?.dinner_count || 0)
        }));
      }
      
      return [];
    } catch (error) {
      console.error("Error fetching house meal attendance:", error);
      return [];
    }
  },

  // Get the raw house attendance data without processing
  getRawHouseAttendance: async (houseId, year, month) => {
    try {
      const response = await apiClient.get(`/meal-attendance/${houseId}/${year}/${month}`);
      console.log("Raw house attendance data for daily counts:", response);
      return response;
    } catch (error) {
      console.error("Error fetching raw house meal attendance:", error);
      return null;
    }
  },

  updateAttendance: async (houseId, date, attendanceData) => {
    try {
      // Ensure date is in YYYY-MM-DD format without timezone issues
      console.log(`Updating attendance for date: ${date}`, attendanceData);
      
      // First check if there's an existing record for this date
      let existingRecord = null;
      try {
        // Try to get the user's attendance for the current month
        const currentDate = new Date(date);
        const year = currentDate.getFullYear();
        const month = (currentDate.getMonth() + 1).toString().padStart(2, '0');
        
        const userAttendance = await mealAttendanceAPI.getUserAttendance(houseId, year, month);
        
        // Find the record for this specific date
        if (Array.isArray(userAttendance)) {
          existingRecord = userAttendance.find(record => 
            (record.date === date || record.meal_date === date)
          );
        }
      } catch (error) {
        console.warn("Could not fetch existing record, proceeding with update:", error);
      }
      
      // Merge the existing data with the new data to preserve other meal types
      const mergedData = existingRecord 
        ? { 
            breakfast: existingRecord.breakfast, 
            lunch: existingRecord.lunch, 
            dinner: existingRecord.dinner,
            ...attendanceData  // This will override only the specific meal type being updated
          }
        : attendanceData;
      
      // The API expects meal_date format but our frontend uses date
      const response = await apiClient.post(`/meal-attendance/${houseId}/${date}`, mergedData);
      console.log("Update attendance response:", response);
      
      // Transform the response to match what the frontend expects
      if (response && typeof response === 'object') {
        // Ensure we have a valid date string
        const mealDate = response.meal_date || date;
        
        // Make sure we preserve all meal types in the response
        return {
          id: response.id, // Keep the ID for reference
          date: mealDate,
          meal_date: mealDate, // Keep original for compatibility
          breakfast: response.breakfast !== undefined ? response.breakfast : (existingRecord?.breakfast || false),
          lunch: response.lunch !== undefined ? response.lunch : (existingRecord?.lunch || false),
          dinner: response.dinner !== undefined ? response.dinner : (existingRecord?.dinner || false)
        };
      }
      
      return response;
    } catch (error) {
      console.error("Error updating meal attendance:", error);
      throw error;
    }
  },

  bulkUpdateAttendance: async (houseId, attendanceData) => {
    try {
      console.log("Bulk updating attendance:", attendanceData);
      return await apiClient.post(`/meal-attendance/${houseId}/bulk`, attendanceData);
    } catch (error) {
      console.error("Error bulk updating meal attendance:", error);
      throw error;
    }
  },

  getSummary: async (houseId, year, month) => {
    try {
      const response = await apiClient.get(`/meal-attendance/${houseId}/${year}/${month}/summary`);
      console.log("Raw summary data:", response);
      
      // Check if response is valid
      if (!response || typeof response !== 'object') {
        console.error("Invalid summary response:", response);
        return {
          total_meals: 0,
          total_breakfast: 0,
          total_lunch: 0,
          total_dinner: 0,
          user_total_meals: 0,
          user_breakfast: 0,
          user_lunch: 0,
          user_dinner: 0,
          total_meal_cost: 0,
          user_meal_cost: 0,
          average_meal_cost: 0,
          user_shares: []
        };
      }
      
      // Check for user_shares in the response
      console.log("Raw user_shares from API:", response.user_shares);
      
      // Ensure user_shares is an array
      const userShares = Array.isArray(response.user_shares) 
        ? response.user_shares 
        : [];
        
      console.log("Processed user_shares:", userShares);
      
      // Get the current user ID
      const currentUserId = apiClient.getUserId();
      console.log("Current user ID:", currentUserId);
      
      // Find the current user's data in user_shares
      const currentUserShare = userShares.find(share => share.user_id === currentUserId);
      
      console.log("Current user share:", currentUserShare);
      console.log("All user shares:", userShares);
      
      // Calculate meal counts from attendance data
      let totalBreakfast = 0;
      let totalLunch = 0;
      let totalDinner = 0;
      let userBreakfast = 0;
      let userLunch = 0;
      let userDinner = 0;
      
      // If we have attendance data in the response, use it to calculate meal counts
      if (response.attendance && Array.isArray(response.attendance)) {
        console.log("Attendance data:", response.attendance);
        
        // Calculate total meals by type
        response.attendance.forEach(member => {
          totalBreakfast += member.summary?.breakfast_count || 0;
          totalLunch += member.summary?.lunch_count || 0;
          totalDinner += member.summary?.dinner_count || 0;
          
          // Calculate user's meals
          if (member.user_id === currentUserId) {
            userBreakfast = member.summary?.breakfast_count || 0;
            userLunch = member.summary?.lunch_count || 0;
            userDinner = member.summary?.dinner_count || 0;
            console.log(`Found user's meal counts: B=${userBreakfast}, L=${userLunch}, D=${userDinner}`);
          }
        });
      } else {
        console.warn("No attendance data found in summary response");
      }
      
      // Create the final summary object
      const summaryObject = {
        // Total meals
        total_meals: response.total_meal_units || 0,
        total_breakfast: totalBreakfast,
        total_lunch: totalLunch,
        total_dinner: totalDinner,
        
        // User meals
        user_total_meals: currentUserShare?.meal_units || 0,
        user_breakfast: userBreakfast,
        user_lunch: userLunch,
        user_dinner: userDinner,
        
        // Cost information
        total_meal_cost: response.total_meal_expense || 0,
        user_meal_cost: currentUserShare?.share || 0,
        average_meal_cost: response.cost_per_meal_unit || 0,
        
        // Include the full user_shares array for member cost calculations
        user_shares: userShares
      };
      
      console.log("Final summary object with user_shares:", summaryObject);
      return summaryObject;
    } catch (error) {
      console.error("Error fetching meal attendance summary:", error);
      return {
        total_meals: 0,
        total_breakfast: 0,
        total_lunch: 0,
        total_dinner: 0,
        user_total_meals: 0,
        user_breakfast: 0,
        user_lunch: 0,
        user_dinner: 0,
        total_meal_cost: 0,
        user_meal_cost: 0,
        average_meal_cost: 0,
        user_shares: []
      };
    }
  }
};

// Balance Transactions Services
export const balanceTransactionsAPI = {
  getAll: async (houseId) => {
    try {
      const response = await apiClient.get(`/balance-transactions/${houseId}`);
      
      // Ensure we return an array with valid transaction objects
      if (Array.isArray(response)) {
        return response.map(tx => ({
          id: tx.id || `tx-${Math.random().toString(36).substring(2, 9)}`,
          type: tx.type || 'other',
          amount: parseFloat(tx.amount || 0),
          description: tx.description || 'Transaction',
          user_id: tx.user_id,
          from_user_id: tx.from_user_id,
          to_user_id: tx.to_user_id,
          created_at: tx.created_at || new Date().toISOString()
        }));
      }
      
      return [];
    } catch (error) {
      console.error("Error fetching balance transactions:", error);
      return [];
    }
  },

  create: async (houseId, transactionData) => {
    try {
      console.log("Creating balance transaction:", transactionData);
      
      // Simplify the transaction types to match our backend endpoints
      let payload;
      
      if (transactionData.type === "income") {
        // Add balance - use the regular expense endpoint but with a positive amount
        payload = {
          amount: transactionData.amount,
          description: transactionData.description || "Balance added",
          is_meal: false
        };
      } else if (transactionData.type === "expense") {
        // Reduce balance - use the regular expense endpoint with a negative amount
        payload = {
          amount: -Math.abs(transactionData.amount),
          description: transactionData.description || "Balance reduced",
          is_meal: false
        };
      } else if (transactionData.type === "transfer") {
        // For transfers, we'll need to create two transactions:
        // 1. Reduce from the sender (negative amount)
        // 2. Add to the receiver (positive amount)
        
        // First, create a negative transaction for the sender
        const senderPayload = {
          amount: -Math.abs(transactionData.amount),
          description: `Transfer to another member: ${transactionData.description || "Balance transfer"}`,
          is_meal: false
        };
        
        // Make the first API call for the sender
        await apiClient.post(`/balance-transactions/${houseId}`, senderPayload);
        
        // Then create a positive transaction for the receiver
        // For this to work, we need to temporarily impersonate the receiver
        const originalUserId = apiClient.getUserId();
        
        try {
          // Set the user ID to the receiver for this request
          apiClient.setTempUserId(transactionData.to_user_id);
          
          const receiverPayload = {
            amount: transactionData.amount,
            description: `Transfer from another member: ${transactionData.description || "Balance transfer"}`,
            is_meal: false
          };
          
          // Make the second API call for the receiver
          await apiClient.post(`/balance-transactions/${houseId}`, receiverPayload);
        } finally {
          // Restore the original user ID
          apiClient.restoreTempUserId();
        }
        
        // Return a success response
        return { success: true, message: "Transfer completed successfully" };
      } else {
        throw new Error("Invalid transaction type");
      }
      
      // For income and expense types, make a single API call
      if (transactionData.type !== "transfer") {
        const response = await apiClient.post(`/balance-transactions/${houseId}`, payload);
        return response;
      }
    } catch (error) {
      console.error("Error creating balance transaction:", error);
      throw error;
    }
  }
};

// Balance Adjustments Services
export const balanceAdjustmentsAPI = {
  getAll: async (houseId) => {
    try {
      const response = await apiClient.get(`/balance-adjustments/${houseId}`);
      
      // Ensure we return an array with valid adjustment objects
      if (Array.isArray(response)) {
        return response.map(adj => ({
          id: adj.id || `adj-${Math.random().toString(36).substring(2, 9)}`,
          adjustment_type: adj.adjustment_type || 'other',
          amount: parseFloat(adj.amount || 0),
          description: adj.description || 'Adjustment',
          user_id: adj.user_id,
          created_by: adj.created_by,
          reference_adjustment_id: adj.reference_adjustment_id,
          created_at: adj.created_at || new Date().toISOString(),
          user: adj.user || { name: 'Unknown' },
          admin: adj.admin || { name: 'Unknown' }
        }));
      }
      
      return [];
    } catch (error) {
      console.error("Error fetching balance adjustments:", error);
      return [];
    }
  },

  getCombinedBalances: async (houseId) => {
    try {
      const response = await apiClient.get(`/balance-adjustments/${houseId}/combined`);
      
      // Ensure we return an array with valid balance objects
      if (Array.isArray(response)) {
        return response.map(balance => ({
          user_id: balance.user_id,
          name: balance.name || 'Unknown',
          email: balance.email || '',
          original_balance: parseFloat(balance.original_balance || 0),
          adjusted_balance: parseFloat(balance.adjusted_balance || 0),
          final_balance: parseFloat(balance.final_balance || 0)
        }));
      }
      
      return [];
    } catch (error) {
      console.error("Error fetching combined balances:", error);
      return [];
    }
  },

  addBalance: async (houseId, data) => {
    try {
      const payload = {
        user_id: data.user_id,
        amount: parseFloat(data.amount),
        description: data.description || 'Balance added'
      };
      
      const response = await apiClient.post(`/balance-adjustments/${houseId}/add`, payload);
      return response;
    } catch (error) {
      console.error("Error adding balance:", error);
      throw error;
    }
  },

  reduceBalance: async (houseId, data) => {
    try {
      const payload = {
        user_id: data.user_id,
        amount: parseFloat(data.amount),
        description: data.description || 'Balance reduced'
      };
      
      const response = await apiClient.post(`/balance-adjustments/${houseId}/reduce`, payload);
      return response;
    } catch (error) {
      console.error("Error reducing balance:", error);
      throw error;
    }
  },

  transferBalance: async (houseId, data) => {
    try {
      const payload = {
        from_user_id: data.from_user_id,
        to_user_id: data.to_user_id,
        amount: parseFloat(data.amount),
        description: data.description || 'Balance transferred'
      };
      
      const response = await apiClient.post(`/balance-adjustments/${houseId}/transfer`, payload);
      return response;
    } catch (error) {
      console.error("Error transferring balance:", error);
      throw error;
    }
  }
};

// Applink Subscription Services (Daily BDT 1.39 Pro Plan)
export const subscriptionAPI = {
  getStatus: async () => {
    return apiClient.get("/subscription/status");
  },

  requestOtp: async ({ phoneNumber, consentAccepted, channel, clientMeta }) => {
    return apiClient.post("/subscription/otp/request", {
      phoneNumber,
      consentAccepted,
      channel,
      clientMeta,
    });
  },

  verifyOtp: async ({ otpSessionId, otp }) => {
    return apiClient.post("/subscription/otp/verify", {
      otpSessionId,
      otp,
    });
  },

  syncStatus: async () => {
    return apiClient.post("/subscription/sync", {});
  },

  unsubscribe: async () => {
    return apiClient.post("/subscription/unsubscribe", {});
  },
};
