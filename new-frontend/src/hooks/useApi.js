import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  authAPI,
  accountsAPI,
  transactionsAPI,
  budgetsAPI,
  goalsAPI,
  notificationsAPI,
  dashboardAPI,
  analyticsAPI,
  bankSyncAPI,
  housesAPI,
  houseExpensesAPI,
  mealAttendanceAPI,
  balanceTransactionsAPI,
  balanceAdjustmentsAPI,
  subscriptionAPI
} from "@/services/api";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";

// Auth Hooks
export const useAuth = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get current location safely
  let isAuthCallback = false;
  let callbackParams = {};
  try {
    const location = useLocation();
    isAuthCallback = location.pathname === "/auth/callback";
    
    // Extract query parameters if we're on the callback page
    if (isAuthCallback) {
      const searchParams = new URLSearchParams(location.search);
      callbackParams = {
        token: searchParams.get('token'),
        id: searchParams.get('id'),
        email: searchParams.get('email'),
        name: searchParams.get('name')
      };
    }
  } catch (error) {
    // If useLocation fails, we're not in a router context
    console.warn("Router context not available");
  }

  const loginMutation = useMutation({
    mutationFn: authAPI.login,
    onSuccess: (data) => {
      console.log("=== LOGIN MUTATION SUCCESS ===");
      console.log("Login success data:", data);
      queryClient.setQueryData(["currentUser"], data.user);
      localStorage.setItem("user", JSON.stringify(data.user)); // ⬅️ Save to localStorage
      toast({
        title: "Welcome back! 👋",
        description: "You've been successfully logged in.",
      });
    },
    onError: (error) => {
      console.log("=== LOGIN MUTATION ERROR ===");
      console.error("Login error:", error);
      toast({
        title: "Login Failed",
        description: error.message || "Please check your credentials.",
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: authAPI.register,
    onSuccess: (data) => {
      if (data?.token && data?.user) {
        queryClient.setQueryData(["currentUser"], data.user);
        localStorage.setItem("user", JSON.stringify(data.user));
        toast({
          title: "Account Created! 🎉",
          description: "Welcome to Fin-Mate!",
        });
        window.location.href = "/dashboard";
        return;
      }
      // Fallback if OTP flow is ever re-enabled
      toast({
        title: "Verification Required",
        description: "Please enter the verification code sent to your phone.",
      });
      window.location.href = `/verify-otp?registrationData=${encodeURIComponent(data.registrationData)}&phoneNumber=${encodeURIComponent(data.phoneNumber)}`;
    },
    onError: (error) => {
      toast({
        title: "Registration Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const verifyOTPMutation = useMutation({
    mutationFn: authAPI.verifyOTP,
    onSuccess: (data) => {
      console.log("OTP verification successful:", data);
      
      if (data && data.token && data.user) {
        queryClient.setQueryData(["currentUser"], data.user);
        localStorage.setItem("user", JSON.stringify(data.user));
        
        // Don't show toast here, let the component handle success
        return data;
      } else {
        console.error("Invalid response from server:", data);
        throw new Error("Invalid response from server");
      }
    },
    onError: (error) => {
      // Don't show toast here, let the component handle the error
      console.error("OTP verification error in mutation:", error);
      throw error;
    },
  });

  const resendOTPMutation = useMutation({
    mutationFn: authAPI.resendOTP,
    onSuccess: () => {
      toast({
        title: "OTP Resent",
        description: "A new verification code has been sent to your phone.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Resend OTP",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const googleLoginMutation = useMutation({
    mutationFn: authAPI.googleLogin,
    // No onSuccess handler needed as the function redirects the browser
    onError: (error) => {
      toast({
        title: "Google Login Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAuthCallbackMutation = useMutation({
    mutationFn: (params) => authAPI.handleAuthCallback(params),
    onSuccess: (data) => {
      queryClient.setQueryData(["currentUser"], data.user);
      toast({
        title: "Welcome to Fin-Mate! 👋",
        description: "You've been successfully logged in with Google.",
      });
      // Redirect to dashboard after successful login
      window.location.href = "/dashboard";
    },
    onError: (error) => {
      toast({
        title: "Authentication Failed",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
      // Redirect to login page on error
      window.location.href = "/auth";
    },
  });

  // Handle OAuth callback automatically
  useEffect(() => {
    if (isAuthCallback && callbackParams.token) {
      handleAuthCallbackMutation.mutate(callbackParams);
    }
  }, [isAuthCallback, callbackParams.token]);

  const logoutMutation = useMutation({
    mutationFn: authAPI.logout,
    onSuccess: () => {
      queryClient.clear();
      localStorage.removeItem("user"); // ⬅️ Remove user on logout
      toast({
        title: "Logged Out",
        description: "You've been successfully logged out.",
      });
    },
  });

  const currentUserQuery = useQuery({
    queryKey: ["currentUser"],
    queryFn: authAPI.getCurrentUser,
    initialData: () => {
      const cached = localStorage.getItem("user");
      if (!cached || cached === "undefined") return undefined;
      try {
        return JSON.parse(cached);
      } catch (e) {
        console.error("Failed to parse cached user:", e);
        return undefined;
      }
    },
    
    staleTime: 5 * 60 * 1000,
  });
  

  return {
    login: loginMutation.mutate,
    register: registerMutation.mutate,
    verifyOTP: verifyOTPMutation.mutate,
    resendOTP: resendOTPMutation.mutate,
    googleLogin: googleLoginMutation.mutate,
    logout: logoutMutation.mutate,
    user: currentUserQuery.data,
    isLoading:
      loginMutation.isPending ||
      registerMutation.isPending ||
      verifyOTPMutation.isPending ||
      resendOTPMutation.isPending ||
      googleLoginMutation.isPending ||
      handleAuthCallbackMutation.isPending ||
      currentUserQuery.isLoading,
    isAuthenticated: !!currentUserQuery.data,
  };
};

// Dashboard Hooks
export const useDashboard = () => {
  const overviewQuery = useQuery({
    queryKey: ["dashboard", "overview"],
    queryFn: dashboardAPI.getOverview,
    staleTime: 30000, // 30 seconds
  });

  const recentTransactionsQuery = useQuery({
    queryKey: ["dashboard", "recent-transactions"],
    queryFn: () => dashboardAPI.getRecentTransactions(10),
    staleTime: 60000, // 1 minute
  });

  const accountSummaryQuery = useQuery({
    queryKey: ["dashboard", "accounts-summary"],
    queryFn: dashboardAPI.getAccountSummary,
    staleTime: 60000,
  });

  return {
    overview: overviewQuery.data,
    recentTransactions: recentTransactionsQuery.data,
    accountSummary: accountSummaryQuery.data,
    isLoading:
      overviewQuery.isLoading ||
      recentTransactionsQuery.isLoading ||
      accountSummaryQuery.isLoading,
    refetch: () => {
      overviewQuery.refetch();
      recentTransactionsQuery.refetch();
      accountSummaryQuery.refetch();
    },
  };
};

// Accounts Hooks
export const useAccounts = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const accountsQuery = useQuery({
    queryKey: ["accounts"],
    queryFn: accountsAPI.getAll,
    staleTime: 300000, // 5 minutes
  });

  const createAccountMutation = useMutation({
    mutationFn: accountsAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      queryClient.invalidateQueries(["dashboard"]);
      toast({
        title: "Account Added! 🏦",
        description: "Your account has been successfully added.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Add Account",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateAccountMutation = useMutation({
    mutationFn: ({ id, data }) => accountsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      toast({
        title: "Account Updated! ✅",
        description: "Your account has been successfully updated.",
      });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: accountsAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      queryClient.invalidateQueries(["dashboard"]);
      toast({
        title: "Account Deleted",
        description: "The account has been removed.",
      });
    },
  });

  return {
    accounts: accountsQuery.data || [],
    isLoading: accountsQuery.isLoading,
    createAccount: createAccountMutation.mutate,
    updateAccount: updateAccountMutation.mutate,
    deleteAccount: deleteAccountMutation.mutate,
    isCreating: createAccountMutation.isPending,
    refetch: accountsQuery.refetch,
  };
};

// Transactions Hooks
export const useTransactions = (params = {}) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const transactionsQuery = useQuery({
    queryKey: ["transactions", params],
    queryFn: () => transactionsAPI.getAll(params),
    staleTime: 60000, // 1 minute
  });

  const createTransactionMutation = useMutation({
    mutationFn: transactionsAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries(["transactions"]);
      queryClient.invalidateQueries(["accounts"]);
      queryClient.invalidateQueries(["dashboard"]);
      toast({
        title: "Transaction Added! 💰",
        description: "Your transaction has been recorded successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Add Transaction",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateTransactionMutation = useMutation({
    mutationFn: ({ id, data }) => transactionsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["transactions"]);
      queryClient.invalidateQueries(["accounts"]);
      toast({
        title: "Transaction Updated! ✅",
        description: "Your transaction has been updated successfully.",
      });
    },
  });

  const deleteTransactionMutation = useMutation({
    mutationFn: transactionsAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries(["transactions"]);
      queryClient.invalidateQueries(["accounts"]);
      toast({
        title: "Transaction Deleted",
        description: "The transaction has been removed.",
      });
    },
  });

  const importTransactionsMutation = useMutation({
    mutationFn: transactionsAPI.bulkImport,
    onSuccess: (data) => {
      queryClient.invalidateQueries(["transactions"]);
      queryClient.invalidateQueries(["accounts"]);
      toast({
        title: "Import Successful! 📊",
        description: `${data.imported} transactions imported successfully.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Import Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const scanReceiptMutation = useMutation({
    mutationFn: transactionsAPI.scanReceipt,
    onError: (error) => {
      toast({
        title: "Failed to Scan Receipt",
        description: error.message || "Please try again with a clearer image.",
        variant: "destructive",
      });
    },
  });

  return {
    transactions: transactionsQuery.data || [],
    isLoading: transactionsQuery.isLoading,
    isRefetching: transactionsQuery.isRefetching,
    createTransaction: createTransactionMutation.mutate,
    updateTransaction: updateTransactionMutation.mutate,
    deleteTransaction: deleteTransactionMutation.mutate,
    importTransactions: importTransactionsMutation.mutate,
    isCreating: createTransactionMutation.isPending,
    isImporting: importTransactionsMutation.isPending,
    refetch: transactionsQuery.refetch,
    scanReceipt: scanReceiptMutation.mutate,
    isScanningReceipt: scanReceiptMutation.isPending,
    scanReceiptData: scanReceiptMutation.data,
    scanReceiptError: scanReceiptMutation.error,
    scanReceiptReset: scanReceiptMutation.reset,
  };
};

// Bank Sync Hooks
export const useBankSync = (accountId) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const formatsQuery = useQuery({
    queryKey: ["bankSync", "formats"],
    queryFn: bankSyncAPI.getFormats,
    staleTime: 3600000, // 1 hour
  });

  const sendersQuery = useQuery({
    queryKey: ["bankSync", "senders"],
    queryFn: bankSyncAPI.getSenders,
    staleTime: 3600000, // 1 hour
  });

  const userBankSendersQuery = useQuery({
    queryKey: ["bankSync", "userBankSenders"],
    queryFn: bankSyncAPI.getUserBankSenders,
    staleTime: 3600000, // 1 hour
  });

  const syncStatusQuery = useQuery({
    queryKey: ["bankSync", "status", accountId],
    queryFn: () => bankSyncAPI.getSyncStatus(accountId),
    staleTime: 60000, // 1 minute
    enabled: !!accountId,
  });

  const refreshUserBankSenders = () => {
    return queryClient.invalidateQueries(["bankSync", "userBankSenders"]);
  };

  const processSmsWithApiKeyMutation = useMutation({
    mutationFn: ({ apiKey, sms }) => bankSyncAPI.processSmsWithApiKey(apiKey, sms),
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      queryClient.invalidateQueries(["transactions"]);
      toast({
        title: "SMS Processed! 📱",
        description: "Bank transaction has been successfully processed.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Process SMS",
        description: error.message || "Please check the SMS format and try again.",
        variant: "destructive",
      });
    },
  });

  const processSmsWithJwtMutation = useMutation({
    mutationFn: ({ accountId, sms }) => bankSyncAPI.processSms(accountId, sms),
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      queryClient.invalidateQueries(["transactions"]);
      toast({
        title: "SMS Processed! 📱",
        description: "Bank transaction has been successfully processed.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Process SMS",
        description: error.message || "Please check the SMS format and try again.",
        variant: "destructive",
      });
    },
  });

  const syncTransactionsMutation = useMutation({
    mutationFn: (accountId) => bankSyncAPI.syncTransactions(accountId),
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      queryClient.invalidateQueries(["transactions"]);
      toast({
        title: "Account Synced! 🔄",
        description: "Your bank transactions have been successfully synced.",
      });
    },
    onError: (error) => {
      toast({
        title: "Sync Failed",
        description: error.message || "Failed to sync with your bank account.",
        variant: "destructive",
      });
    },
  });

  const regenerateApiKeyMutation = useMutation({
    mutationFn: (accountId) => bankSyncAPI.regenerateApiKey(accountId),
    onSuccess: () => {
      queryClient.invalidateQueries(["accounts"]);
      toast({
        title: "API Key Regenerated! 🔑",
        description: "Your bank account API key has been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Regenerate API Key",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    formats: formatsQuery.data || [],
    senders: sendersQuery.data || [],
    userBankSenders: userBankSendersQuery.data?.senders || [],
    userBankSendersLastUpdated: userBankSendersQuery.data?.last_updated,
    syncStatus: syncStatusQuery.data,
    isLoading: formatsQuery.isLoading || syncStatusQuery.isLoading || userBankSendersQuery.isLoading,
    processSmsWithApiKey: processSmsWithApiKeyMutation.mutate,
    processSmsWithJwt: processSmsWithJwtMutation.mutate,
    syncTransactions: syncTransactionsMutation.mutate,
    regenerateApiKey: regenerateApiKeyMutation.mutate,
    refreshUserBankSenders,
    isProcessing: processSmsWithApiKeyMutation.isPending || processSmsWithJwtMutation.isPending,
    isSyncing: syncTransactionsMutation.isPending,
    isRegenerating: regenerateApiKeyMutation.isPending,
  };
};

// Budgets Hooks
export const useBudgets = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const budgetsQuery = useQuery({
    queryKey: ["budgets"],
    queryFn: budgetsAPI.getAll,
    staleTime: 300000, // 5 minutes
  });

  const createBudgetMutation = useMutation({
    mutationFn: budgetsAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries(["budgets"]);
      toast({
        title: "Budget Created! 💰",
        description: "Your budget has been set up successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Create Budget",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateBudgetMutation = useMutation({
    mutationFn: ({ id, data }) => budgetsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["budgets"]);
      toast({
        title: "Budget Updated! ✅",
        description: "Your budget has been updated successfully.",
      });
    },
  });

  const deleteBudgetMutation = useMutation({
    mutationFn: budgetsAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries(["budgets"]);
      toast({
        title: "Budget Deleted",
        description: "The budget has been removed.",
      });
    },
  });

  // Function to get detailed budget progress
  const getBudgetProgress = async (budgetId) => {
    try {
      const progressData = await budgetsAPI.getProgress(budgetId);
      
      // Update the budget in the cache with the progress data
      queryClient.setQueryData(['budgets'], (oldData) => {
        if (!oldData) return oldData;
        
        return oldData.map(budget => {
          if (budget.id === budgetId) {
            return { ...budget, progress: progressData.progress };
          }
          return budget;
        });
      });
      
      return progressData;
    } catch (error) {
      console.error('Error fetching budget progress:', error);
      throw error;
    }
  };

  // Function to refresh all budgets
  const refreshBudgets = async () => {
    try {
      const result = await budgetsAPI.refreshAll();
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
      return result;
    } catch (error) {
      console.error('Error refreshing budgets:', error);
      throw error;
    }
  };

  return {
    budgets: budgetsQuery.data || [],
    isLoading: budgetsQuery.isLoading,
    isRefetching: budgetsQuery.isRefetching,
    refetch: budgetsQuery.refetch,
    createBudget: createBudgetMutation.mutate,
    isCreating: createBudgetMutation.isPending,
    updateBudget: updateBudgetMutation.mutate,
    isUpdating: updateBudgetMutation.isPending,
    deleteBudget: deleteBudgetMutation.mutate,
    isDeleting: deleteBudgetMutation.isPending,
    getBudgetProgress,
    refreshBudgets,
  };
};

// Goals Hooks
export const useGoals = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const goalsQuery = useQuery({
    queryKey: ["goals"],
    queryFn: goalsAPI.getAll,
    staleTime: 300000, // 5 minutes
  });

  const createGoalMutation = useMutation({
    mutationFn: goalsAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries(["goals"]);
      toast({
        title: "Goal Created! 🎯",
        description: "Your savings goal has been set up successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Create Goal",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateGoalMutation = useMutation({
    mutationFn: ({ id, data }) => goalsAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["goals"]);
      toast({
        title: "Goal Updated! ✅",
        description: "Your goal has been updated successfully.",
      });
    },
  });

  const deleteGoalMutation = useMutation({
    mutationFn: goalsAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries(["goals"]);
      toast({
        title: "Goal Deleted",
        description: "The goal has been removed.",
      });
    },
  });

  const addContributionMutation = useMutation({
    mutationFn: ({ id, data }) => goalsAPI.addContribution(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["goals"]);
      toast({
        title: "Contribution Added! 🎉",
        description: "Your goal contribution has been recorded.",
      });
    },
  });

  return {
    goals: goalsQuery.data || [],
    isLoading: goalsQuery.isLoading,
    createGoal: createGoalMutation.mutate,
    updateGoal: updateGoalMutation.mutate,
    deleteGoal: deleteGoalMutation.mutate,
    addContribution: addContributionMutation.mutate,
    isCreating: createGoalMutation.isPending,
    refetch: goalsQuery.refetch,
  };
};

// Notifications Hooks
export const useNotifications = () => {
  const queryClient = useQueryClient();

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: notificationsAPI.getAll,
    staleTime: 60000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // Auto-refetch every 5 minutes
  });

  const markAsReadMutation = useMutation({
    mutationFn: notificationsAPI.markAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries(["notifications"]);
    },
  });

  return {
    notifications: notificationsQuery.data || [],
    isLoading: notificationsQuery.isLoading,
    markAsRead: markAsReadMutation.mutate,
    refetch: notificationsQuery.refetch,
  };
};

// Analytics Hooks
export const useAnalytics = (params = {}) => {
  const spendingBreakdownQuery = useQuery({
    queryKey: ["analytics", "spending-breakdown", params],
    queryFn: () => analyticsAPI.getSpendingBreakdown(params),
    staleTime: 300000, // 5 minutes
  });

  const incomeVsExpensesQuery = useQuery({
    queryKey: ["analytics", "income-vs-expenses", params],
    queryFn: () => analyticsAPI.getIncomeVsExpenses(params),
    staleTime: 300000,
  });

  return {
    spendingBreakdown: spendingBreakdownQuery.data,
    incomeVsExpenses: incomeVsExpensesQuery.data,
    isLoading:
      spendingBreakdownQuery.isLoading ||
      incomeVsExpensesQuery.isLoading,
    refetch: () => {
      spendingBreakdownQuery.refetch();
      incomeVsExpensesQuery.refetch();
    },
  };
};

// Houses Hooks
export const useHouses = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const housesQuery = useQuery({
    queryKey: ["houses"],
    queryFn: housesAPI.getAll,
    staleTime: 300000, // 5 minutes
  });

  const createHouseMutation = useMutation({
    mutationFn: housesAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries(["houses"]);
      toast({
        title: "House Created! 🏠",
        description: "Your house has been successfully created.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Create House",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateHouseMutation = useMutation({
    mutationFn: ({ id, data }) => housesAPI.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["houses"]);
      toast({
        title: "House Updated! ✅",
        description: "Your house has been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Update House",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteHouseMutation = useMutation({
    mutationFn: housesAPI.delete,
    onSuccess: () => {
      queryClient.invalidateQueries(["houses"]);
      toast({
        title: "House Deleted",
        description: "The house has been successfully deleted.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Delete House",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  return {
    houses: housesQuery.data || [],
    isLoading: housesQuery.isLoading,
    isRefetching: housesQuery.isRefetching,
    createHouse: createHouseMutation.mutate,
    updateHouse: updateHouseMutation.mutate,
    deleteHouse: deleteHouseMutation.mutate,
    isCreating: createHouseMutation.isPending,
    isUpdating: updateHouseMutation.isPending,
    isDeleting: deleteHouseMutation.isPending,
    refetch: housesQuery.refetch,
  };
};

// House Details Hook
export const useHouseDetails = (houseId) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const houseQuery = useQuery({
    queryKey: ["houses", houseId],
    queryFn: () => housesAPI.getById(houseId),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId,
  });

  const inviteMemberMutation = useMutation({
    mutationFn: (email) => housesAPI.inviteMember(houseId, email),
    onSuccess: () => {
      queryClient.invalidateQueries(["houses", houseId]);
      toast({
        title: "Invitation Sent! 📧",
        description: "The invitation has been sent successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Send Invitation",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateMemberMutation = useMutation({
    mutationFn: ({ memberId, data }) => housesAPI.updateMember(houseId, memberId, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["houses", houseId]);
      toast({
        title: "Member Updated! ✅",
        description: "The member has been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Update Member",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (memberId) => housesAPI.removeMember(houseId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries(["houses", houseId]);
      toast({
        title: "Member Removed",
        description: "The member has been successfully removed.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Remove Member",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (settingsData) => housesAPI.updateSettings(houseId, settingsData),
    onSuccess: () => {
      queryClient.invalidateQueries(["houses", houseId]);
      toast({
        title: "Settings Updated! ⚙️",
        description: "The house settings have been successfully updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to Update Settings",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  return {
    house: houseQuery.data,
    isLoading: houseQuery.isLoading,
    inviteMember: inviteMemberMutation.mutate,
    updateMember: updateMemberMutation.mutate,
    removeMember: removeMemberMutation.mutate,
    updateSettings: updateSettingsMutation.mutate,
    isInviting: inviteMemberMutation.isPending,
    isUpdatingMember: updateMemberMutation.isPending,
    isRemovingMember: removeMemberMutation.isPending,
    isUpdatingSettings: updateSettingsMutation.isPending,
    refetch: houseQuery.refetch,
  };
};

// House Expenses Hooks
export const useHouseExpenses = (houseId) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const expensesQuery = useQuery({
    queryKey: ["houseExpenses", houseId],
    queryFn: () => houseExpensesAPI.getAll(houseId),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    onError: (error) => {
      console.error("Failed to fetch house expenses:", error);
    }
  });

  const summaryQuery = useQuery({
    queryKey: ["houseExpensesSummary", houseId],
    queryFn: () => houseExpensesAPI.getSummary(houseId),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    onError: (error) => {
      console.error("Failed to fetch house expenses summary:", error);
    }
  });

  const createExpenseMutation = useMutation({
    mutationFn: (expenseData) => houseExpensesAPI.create(houseId, expenseData),
    onSuccess: () => {
      queryClient.invalidateQueries(["houseExpenses", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      toast({
        title: "Expense Added! 💸",
        description: "The expense has been successfully added.",
      });
    },
    onError: (error) => {
      console.error("Failed to add expense:", error);
      toast({
        title: "Failed to Add Expense",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateExpenseMutation = useMutation({
    mutationFn: ({ expenseId, data }) => houseExpensesAPI.update(houseId, expenseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["houseExpenses", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      toast({
        title: "Expense Updated! ✅",
        description: "The expense has been successfully updated.",
      });
    },
    onError: (error) => {
      console.error("Failed to update expense:", error);
      toast({
        title: "Failed to Update Expense",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteExpenseMutation = useMutation({
    mutationFn: (expenseId) => houseExpensesAPI.delete(houseId, expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries(["houseExpenses", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      toast({
        title: "Expense Deleted",
        description: "The expense has been successfully deleted.",
      });
    },
    onError: (error) => {
      console.error("Failed to delete expense:", error);
      toast({
        title: "Failed to Delete Expense",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Process summary data to ensure it has the correct structure
  const processedSummary = summaryQuery.data ? {
    member_balances: Array.isArray(summaryQuery.data.member_balances) 
      ? summaryQuery.data.member_balances.map(member => ({
          user_id: member.user_id,
          name: member.name || 'Unknown',
          email: member.email || '',
          balance: parseFloat(member.balance || 0),
          expenses: parseFloat(member.expenses || 0),
          contributions: parseFloat(member.contributions || 0),
          meal_expenses: parseFloat(member.meal_expenses || 0),
          fixed_expenses: parseFloat(member.fixed_expenses || 0),
          meal_units: parseFloat(member.meal_units || 0)
        }))
      : [],
    settlements: Array.isArray(summaryQuery.data.settlements) 
      ? summaryQuery.data.settlements 
      : [],
    total_expenses: parseFloat(summaryQuery.data.total_expenses || 0),
    total_contributions: parseFloat(summaryQuery.data.total_contributions || 0),
    total_meal_expenses: parseFloat(summaryQuery.data.total_meal_expenses || 0),
    total_fixed_expenses: parseFloat(summaryQuery.data.total_fixed_expenses || 0),
    total_balance: parseFloat(summaryQuery.data.total_balance || 0),
    expense_totals: summaryQuery.data.expense_totals || {},
    meal_data: summaryQuery.data.meal_data || {}
  } : {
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

  return {
    expenses: expensesQuery.data || [],
    summary: processedSummary,
    isLoading: expensesQuery.isLoading || summaryQuery.isLoading,
    isError: expensesQuery.isError || summaryQuery.isError,
    error: expensesQuery.error || summaryQuery.error,
    createExpense: createExpenseMutation.mutate,
    updateExpense: updateExpenseMutation.mutate,
    deleteExpense: deleteExpenseMutation.mutate,
    isCreating: createExpenseMutation.isPending,
    isUpdating: updateExpenseMutation.isPending,
    isDeleting: deleteExpenseMutation.isPending,
    refetch: () => {
      expensesQuery.refetch();
      summaryQuery.refetch();
    },
  };
};

// Meal Attendance Hooks
export const useMealAttendance = (houseId, year, month) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [localUserAttendance, setLocalUserAttendance] = useState([]);

  const userAttendanceQuery = useQuery({
    queryKey: ["mealAttendanceUser", houseId, year, month],
    queryFn: () => mealAttendanceAPI.getUserAttendance(houseId, year, month),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId && !!year && !!month,
    onSuccess: (data) => {
      console.log("User attendance data received:", data);
      // Normalize data format to ensure consistent structure
      const normalizedData = Array.isArray(data) ? data.map(record => {
        // Ensure we have valid date fields
        const dateStr = record.date || record.meal_date || "";
        
        return {
          date: dateStr,
          meal_date: dateStr, // Keep both fields for compatibility
          breakfast: record.breakfast || false,
          lunch: record.lunch || false,
          dinner: record.dinner || false
        };
      }) : [];
      
      console.log("Normalized user attendance data:", normalizedData);
      
      // Update local state when data is fetched
      setLocalUserAttendance(normalizedData);
    }
  });

  const houseAttendanceQuery = useQuery({
    queryKey: ["mealAttendanceHouse", houseId, year, month],
    queryFn: () => mealAttendanceAPI.getHouseAttendance(houseId, year, month),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId && !!year && !!month,
  });

  const summaryQuery = useQuery({
    queryKey: ["mealAttendanceSummary", houseId, year, month],
    queryFn: () => mealAttendanceAPI.getSummary(houseId, year, month),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId && !!year && !!month,
    onSuccess: (data) => {
      console.log("Summary data received in hook:", data);
      // Make sure we have the user_shares data
      if (data && data.user_shares) {
        console.log("User shares in hook:", data.user_shares);
      }
    }
  });

  const updateAttendanceMutation = useMutation({
    mutationFn: ({ date, data, optimistic }) => {
      // Skip the API call if this is an optimistic update
      if (optimistic) {
        // Return a mock response that matches the expected structure
        return Promise.resolve({
          date,
          meal_date: date,
          ...data
        });
      }
      
      // Otherwise, make the real API call
      return mealAttendanceAPI.updateAttendance(houseId, date, data);
    },
    onMutate: async ({ date, data, optimistic }) => {
      console.log(`${optimistic ? 'Optimistically' : 'Actually'} updating attendance for date: ${date}`, data);
      
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["mealAttendanceUser", houseId, year, month] });
      
      // Snapshot the previous value
      const previousUserAttendance = queryClient.getQueryData(["mealAttendanceUser", houseId, year, month]) || [];
      
      // Get the current local state or the query cache
      const currentAttendance = localUserAttendance.length > 0 
        ? [...localUserAttendance] 
        : [...(previousUserAttendance || [])];
      
      // Find if there's an existing record for this date
      const existingIndex = currentAttendance.findIndex(a => 
        (a.date === date || a.meal_date === date)
      );
      
      // Create a new array with the updated record
      let updatedAttendance;
      
      if (existingIndex >= 0) {
        // Update existing record
        updatedAttendance = currentAttendance.map((record, index) => {
          if (index === existingIndex) {
            // For each meal type in data, update the record
            const updatedRecord = { ...record };
            
            // Only update the specific meal type that was changed
            Object.keys(data).forEach(mealType => {
              if (mealType === 'breakfast' || mealType === 'lunch' || mealType === 'dinner') {
                updatedRecord[mealType] = data[mealType];
              }
            });
            
            return {
              ...updatedRecord,
              date: date,
              meal_date: date
            };
          }
          return record;
        });
      } else {
        // Add new record
        updatedAttendance = [
          ...currentAttendance,
          {
            date: date,
            meal_date: date,
            breakfast: data.breakfast !== undefined ? data.breakfast : false,
            lunch: data.lunch !== undefined ? data.lunch : false,
            dinner: data.dinner !== undefined ? data.dinner : false
          }
        ];
      }
      
      console.log("Updated attendance after update:", updatedAttendance);
      
      // Update local state
      setLocalUserAttendance(updatedAttendance);
      
      // Also update the query cache
      queryClient.setQueryData(["mealAttendanceUser", houseId, year, month], updatedAttendance);
      
      return { previousUserAttendance };
    },
    onSuccess: (data, variables) => {
      // Skip further processing if this was just an optimistic update
      if (variables.optimistic) {
        return;
      }
      
      console.log("Attendance update success:", data);
      
      // Get the current local state
      const currentAttendance = [...localUserAttendance];
      
      // Ensure we have valid date strings for comparison
      const variableDate = variables.date || "";
      const responseDate = data.date || data.meal_date || "";
      
      // Find if there's an existing record for this date
      const existingIndex = currentAttendance.findIndex(a => 
        (a.date && a.date === variableDate) || 
        (a.date && a.date === responseDate) || 
        (a.meal_date && a.meal_date === variableDate) ||
        (a.meal_date && a.meal_date === responseDate)
      );
      
      // Create a new array with the updated record from the server
      let updatedAttendance;
      
      if (existingIndex >= 0) {
        // Update existing record
        updatedAttendance = currentAttendance.map((record, index) => {
          if (index === existingIndex) {
            return {
              ...record,
              breakfast: data.breakfast !== undefined ? data.breakfast : record.breakfast,
              lunch: data.lunch !== undefined ? data.lunch : record.lunch,
              dinner: data.dinner !== undefined ? data.dinner : record.dinner,
              date: responseDate || variableDate,
              meal_date: responseDate || variableDate
            };
          }
          return record;
        });
      } else {
        // Add new record
        updatedAttendance = [
          ...currentAttendance,
          {
            date: responseDate || variableDate,
            meal_date: responseDate || variableDate,
            breakfast: data.breakfast !== undefined ? data.breakfast : false,
            lunch: data.lunch !== undefined ? data.lunch : false,
            dinner: data.dinner !== undefined ? data.dinner : false
          }
        ];
      }
      
      console.log("Updated attendance after server response:", updatedAttendance);
      
      // Update local state
      setLocalUserAttendance(updatedAttendance);
      
      // Update the query cache
      queryClient.setQueryData(["mealAttendanceUser", houseId, year, month], updatedAttendance);
      
      // Also invalidate related queries
      queryClient.invalidateQueries(["mealAttendanceHouse", houseId, year, month]);
      queryClient.invalidateQueries(["mealAttendanceSummary", houseId, year, month]);
      
      toast({
        title: "Attendance Updated! ✅",
        description: "Your meal attendance has been successfully updated.",
      });
    },
    onError: (error, variables, context) => {
      // Skip error handling for optimistic updates
      if (variables.optimistic) {
        return;
      }
      
      console.error("Error updating attendance:", error);
      
      // Revert to previous state if mutation fails
      if (context?.previousUserAttendance) {
        setLocalUserAttendance(context.previousUserAttendance);
        queryClient.setQueryData(["mealAttendanceUser", houseId, year, month], context.previousUserAttendance);
      }
      
      toast({
        title: "Failed to Update Attendance",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const bulkUpdateAttendanceMutation = useMutation({
    mutationFn: (attendanceData) => mealAttendanceAPI.bulkUpdateAttendance(houseId, attendanceData),
    onSuccess: () => {
      queryClient.invalidateQueries(["mealAttendanceUser", houseId, year, month]);
      queryClient.invalidateQueries(["mealAttendanceHouse", houseId, year, month]);
      queryClient.invalidateQueries(["mealAttendanceSummary", houseId, year, month]);
      toast({
        title: "Attendance Updated! ✅",
        description: "Meal attendance has been successfully updated.",
      });
    },
    onError: (error) => {
      console.error("Error bulk updating attendance:", error);
      toast({
        title: "Failed to Update Attendance",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Process house attendance data to ensure it's an array
  let processedHouseAttendance = [];
  if (houseAttendanceQuery.data) {
    if (Array.isArray(houseAttendanceQuery.data)) {
      processedHouseAttendance = houseAttendanceQuery.data;
    } else if (houseAttendanceQuery.data.attendance && Array.isArray(houseAttendanceQuery.data.attendance)) {
      processedHouseAttendance = houseAttendanceQuery.data.attendance;
    }
  }

  // Use the local state if it has data, otherwise use the query data
  const effectiveUserAttendance = localUserAttendance.length > 0 
    ? localUserAttendance 
    : (userAttendanceQuery.data || []);

  // Ensure the summary data includes user_shares
  const processedSummary = summaryQuery.data || {};
  if (processedSummary && !processedSummary.user_shares && summaryQuery.data?.user_shares) {
    processedSummary.user_shares = summaryQuery.data.user_shares;
  }

  return {
    userAttendance: localUserAttendance.length > 0 ? localUserAttendance : userAttendanceQuery.data || [],
    houseAttendance: houseAttendanceQuery.data || [],
    summary: processedSummary,
    isLoading: userAttendanceQuery.isLoading || houseAttendanceQuery.isLoading,
    isLoadingSummary: summaryQuery.isLoading,
    updateAttendance: updateAttendanceMutation.mutate,
    bulkUpdateAttendance: bulkUpdateAttendanceMutation.mutate,
    refetch: () => {
      userAttendanceQuery.refetch();
      houseAttendanceQuery.refetch();
      summaryQuery.refetch();
    },
    refetchSummary: () => {
      summaryQuery.refetch();
    }
  };
};

// Balance Transactions Hooks
export const useBalanceTransactions = (houseId) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const transactionsQuery = useQuery({
    queryKey: ["balanceTransactions", houseId],
    queryFn: () => balanceTransactionsAPI.getAll(houseId),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    onError: (error) => {
      console.error("Failed to fetch balance transactions:", error);
    }
  });

  const createTransactionMutation = useMutation({
    mutationFn: (transactionData) => balanceTransactionsAPI.create(houseId, transactionData),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries(["balanceTransactions", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      
      // Show appropriate success message based on transaction type
      let title = "Transaction Added! 💰";
      let description = "The balance transaction has been successfully added.";
      
      if (variables.type === "income") {
        title = "Balance Added! 💰";
        description = "The member's balance has been increased.";
      } else if (variables.type === "expense") {
        title = "Balance Reduced! 💸";
        description = "The member's balance has been decreased.";
      } else if (variables.type === "transfer") {
        title = "Balance Transferred! 🔄";
        description = "The balance has been transferred between members.";
      }
      
      toast({
        title,
        description,
      });
    },
    onError: (error) => {
      console.error("Failed to create balance transaction:", error);
      toast({
        title: "Failed to Process Transaction",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Ensure transactions is always an array
  const transactions = transactionsQuery.data && Array.isArray(transactionsQuery.data) 
    ? transactionsQuery.data 
    : [];

  return {
    transactions,
    isLoading: transactionsQuery.isLoading,
    isError: transactionsQuery.isError,
    error: transactionsQuery.error,
    createTransaction: createTransactionMutation.mutate,
    isCreating: createTransactionMutation.isPending,
    refetch: transactionsQuery.refetch,
  };
};

// Balance Adjustments Hooks
export const useBalanceAdjustments = (houseId) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const adjustmentsQuery = useQuery({
    queryKey: ["balanceAdjustments", houseId],
    queryFn: () => balanceAdjustmentsAPI.getAll(houseId),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    onError: (error) => {
      console.error("Failed to fetch balance adjustments:", error);
    }
  });

  const combinedBalancesQuery = useQuery({
    queryKey: ["combinedBalances", houseId],
    queryFn: () => balanceAdjustmentsAPI.getCombinedBalances(houseId),
    staleTime: 300000, // 5 minutes
    enabled: !!houseId,
    retry: 3,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    onError: (error) => {
      console.error("Failed to fetch combined balances:", error);
    }
  });

  const addBalanceMutation = useMutation({
    mutationFn: (data) => balanceAdjustmentsAPI.addBalance(houseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["balanceAdjustments", houseId]);
      queryClient.invalidateQueries(["combinedBalances", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      
      toast({
        title: "Balance Added! 💰",
        description: "The member's balance has been increased.",
      });
    },
    onError: (error) => {
      console.error("Failed to add balance:", error);
      toast({
        title: "Failed to Add Balance",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const reduceBalanceMutation = useMutation({
    mutationFn: (data) => balanceAdjustmentsAPI.reduceBalance(houseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["balanceAdjustments", houseId]);
      queryClient.invalidateQueries(["combinedBalances", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      
      toast({
        title: "Balance Reduced! 💸",
        description: "The member's balance has been decreased.",
      });
    },
    onError: (error) => {
      console.error("Failed to reduce balance:", error);
      toast({
        title: "Failed to Reduce Balance",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const transferBalanceMutation = useMutation({
    mutationFn: (data) => balanceAdjustmentsAPI.transferBalance(houseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["balanceAdjustments", houseId]);
      queryClient.invalidateQueries(["combinedBalances", houseId]);
      queryClient.invalidateQueries(["houseExpensesSummary", houseId]);
      
      toast({
        title: "Balance Transferred! 🔄",
        description: "The balance has been transferred between members.",
      });
    },
    onError: (error) => {
      console.error("Failed to transfer balance:", error);
      toast({
        title: "Failed to Transfer Balance",
        description: error.message || "Please try again.",
        variant: "destructive",
      });
    },
  });

  // Ensure adjustments is always an array
  const adjustments = adjustmentsQuery.data && Array.isArray(adjustmentsQuery.data) 
    ? adjustmentsQuery.data 
    : [];

  // Ensure combinedBalances is always an array
  const combinedBalances = combinedBalancesQuery.data && Array.isArray(combinedBalancesQuery.data) 
    ? combinedBalancesQuery.data 
    : [];

  return {
    adjustments,
    combinedBalances,
    isLoading: adjustmentsQuery.isLoading || combinedBalancesQuery.isLoading,
    isError: adjustmentsQuery.isError || combinedBalancesQuery.isError,
    error: adjustmentsQuery.error || combinedBalancesQuery.error,
    addBalance: addBalanceMutation.mutate,
    reduceBalance: reduceBalanceMutation.mutate,
    transferBalance: transferBalanceMutation.mutate,
    isAdding: addBalanceMutation.isPending,
    isReducing: reduceBalanceMutation.isPending,
    isTransferring: transferBalanceMutation.isPending,
    refetch: () => {
      adjustmentsQuery.refetch();
      combinedBalancesQuery.refetch();
    },
  };
};

// Applink Subscription Hook (reads local DB mirror; zero Applink calls on normal page loads)
export const useSubscription = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const hasToken = !!localStorage.getItem("fin_mate_token");

  const statusQuery = useQuery({
    queryKey: ["subscriptionStatus"],
    queryFn: subscriptionAPI.getStatus,
    enabled: hasToken,
    staleTime: 60 * 1000,
    retry: 1,
  });

  const requestOtpMutation = useMutation({
    mutationFn: subscriptionAPI.requestOtp,
    onError: (error) => {
      toast({
        title: "Could not send PIN",
        description: error.message || "Please check your Banglalink number and try again.",
        variant: "destructive",
      });
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: subscriptionAPI.verifyOtp,
    onSuccess: (data) => {
      if (data?.subscription) {
        queryClient.setQueryData(["subscriptionStatus"], data.subscription);
      } else {
        queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
      }
    },
    onError: (error) => {
      toast({
        title: "Verification Failed",
        description: error.message || "Please check the PIN and try again.",
        variant: "destructive",
      });
    },
  });

  const syncStatusMutation = useMutation({
    mutationFn: subscriptionAPI.syncStatus,
    onSuccess: (data) => {
      if (data?.subscription) {
        queryClient.setQueryData(["subscriptionStatus"], data.subscription);
      } else {
        queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
      }
    },
    onError: (error) => {
      toast({
        title: "Status Sync Failed",
        description: error.message || "Unable to refresh subscription status right now.",
        variant: "destructive",
      });
    },
  });

  const unsubscribeMutation = useMutation({
    mutationFn: subscriptionAPI.unsubscribe,
    onSuccess: (data) => {
      if (data?.subscription) {
        queryClient.setQueryData(["subscriptionStatus"], data.subscription);
      } else {
        queryClient.invalidateQueries({ queryKey: ["subscriptionStatus"] });
      }
      toast({
        title: "Unsubscribed",
        description: "Your Fin-Mate Pro daily subscription has been cancelled.",
      });
    },
    onError: (error) => {
      toast({
        title: "Unsubscribe Failed",
        description: error.message || "Please try again or cancel via Banglalink SMS.",
        variant: "destructive",
      });
    },
  });

  const subscription = statusQuery.data || null;
  const status = subscription?.status || "UNREGISTERED";
  const isSubscribed = Boolean(subscription?.isSubscribed);
  const isPending = Boolean(subscription?.isPending);

  return {
    subscription,
    status,
    isSubscribed,
    isPending,
    isLoading: hasToken && statusQuery.isLoading,
    isError: statusQuery.isError,
    refetch: statusQuery.refetch,
    requestOtp: requestOtpMutation.mutateAsync,
    verifyOtp: verifyOtpMutation.mutateAsync,
    syncStatus: syncStatusMutation.mutateAsync,
    unsubscribe: unsubscribeMutation.mutateAsync,
    isRequestingOtp: requestOtpMutation.isPending,
    isVerifyingOtp: verifyOtpMutation.isPending,
    isSyncing: syncStatusMutation.isPending,
    isUnsubscribing: unsubscribeMutation.isPending,
  };
};
