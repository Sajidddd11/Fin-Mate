import React, { createContext, useContext, useEffect, useState } from "react";
import { useAuth as useAuthApi } from "@/hooks/useApi"; // useApi.js
import { useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency } from "@/lib/utils";

const AuthContext = createContext(undefined);

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const {
    user,
    login,
    register,
    logout,
    googleLogin,
    verifyOTP,
    resendOTP,
    isAuthenticated,
    isLoading,
  } = useAuthApi();
  
  const { toast } = useToast();
  const [isInitialized, setIsInitialized] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    // Assume auth check is happening via React Query automatically
    if (!isLoading) {
      setIsInitialized(true);
    }
  }, [isLoading]);

  // Add transaction notification functionality
  useEffect(() => {
    if (isAuthenticated) {
      // Set up event listener for wallet transactions
      const handleWalletTransaction = (event) => {
        // Check if the event is a custom event for wallet transactions
        if (event.detail && event.detail.transaction) {
          const { transaction } = event.detail;
          
          // Show toast notification
          toast({
            title: `Wallet ${transaction.type === 'income' ? 'Deposit' : 'Payment'} Received`,
            description: `${transaction.type === 'income' ? 'Added' : 'Spent'} ${formatCurrency(transaction.amount)}`,
            variant: "default",
          });
        }
      };
      
      // Add event listener
      window.addEventListener('wallet-transaction', handleWalletTransaction);
      
      // Clean up event listener
      return () => {
        window.removeEventListener('wallet-transaction', handleWalletTransaction);
      };
    }
  }, [isAuthenticated, toast]);

  // Function to get the auth token
  const getToken = async () => {
    return apiClient.getToken();
  };

  const value = {
    user,
    login,
    register,
    logout,
    googleLogin,
    verifyOTP,
    resendOTP,
    isAuthenticated,
    isLoading,
    isInitialized,
    getToken,
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-finmate-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Fin-Mate...</p>
        </div>
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
