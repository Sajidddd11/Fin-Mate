import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { AuthProvider, useAuthContext } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { useEffect, useState, useRef } from "react";
import { initializeApp, isNative } from "@/services/capacitor-service";
import { App as CapacitorApp } from '@capacitor/app';
import statusBarService from "@/services/statusBarService";
import AndroidRouteHandler from "@/components/AndroidRouteHandler";
import AndroidSplashScreen from "@/components/AndroidSplashScreen";
import AndroidStatusBarManager from "@/components/AndroidStatusBarManager";
import { AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/useApi";
import { useToast } from "@/hooks/use-toast";
import { bluetoothWalletService } from "@/services/bluetooth-wallet-service";
import { subscriptionAPI } from "@/services/api";

// Import pages
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import Accounts from "./pages/Accounts";
import Transactions from "./pages/Transactions";
import Budgets from "./pages/Budgets";
import Goals from "./pages/Goals";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";
import VerifyOTP from "./pages/VerifyOTP";
import PhoneVerification from "./pages/PhoneVerification";
import FinmateAI from "./pages/FinmateAI";
import Profile from "./pages/Profile";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

// Import bachelor house pages
import Houses from "./pages/Houses";
import HouseDetail from "./pages/HouseDetail";
import HouseExpenses from "./pages/HouseExpenses";
import MealAttendance from "./pages/MealAttendance";
import HouseBalance from "./pages/HouseBalance";

const queryClient = new QueryClient();

// Protected route component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuthContext();

  // Debug logging
  console.log('ProtectedRoute render:', { 
    isAuthenticated, 
    isLoading, 
    pathname: window.location.pathname 
  });
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-finmate-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading...</p>
        </div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    console.log('ProtectedRoute: User not authenticated, redirecting to /auth');
    return <Navigate to="/auth" replace />;
  }
  
  console.log('ProtectedRoute: User authenticated, rendering children');
  return children;
};

// Auth callback component
const AuthCallback = () => {
  const navigate = useNavigate();
  const { handleAuthCallbackMutation } = useAuth();
  const [error, setError] = useState(null);
  
  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Extract query parameters from URL
        const urlParams = new URLSearchParams(window.location.search);
        const params = {
          token: urlParams.get('token'),
          id: urlParams.get('id'),
          email: urlParams.get('email'),
          name: urlParams.get('name'),
          avatar: urlParams.get('avatar')
        };
        
        // Validate required parameters
        if (!params.token || !params.id || !params.email) {
          throw new Error('Invalid authentication data received');
        }
        
        // Process the auth callback using the mutat ion
        await handleAuthCallbackMutation.mutateAsync(params);
        
        // Navigate to dashboard after successful authentication
        navigate('/dashboard');
      } catch (err) {
        console.error('Authentication callback error:', err);
        setError(err.message || 'Authentication failed');
        
        // Navigate to auth page after a delay
        setTimeout(() => {
          navigate('/auth', { 
            state: { error: 'Authentication failed. Please try again.' } 
          });
        }, 3000);
      }
    };
    
    handleCallback();
  }, [navigate, handleAuthCallbackMutation]);
  
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
        <div className="text-center">
          <div className="text-red-500 mb-4">
            <AlertCircle className="h-12 w-12 mx-auto" />
          </div>
          <p className="text-gray-600 dark:text-gray-300">{error}</p>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Redirecting to login page...</p>
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-finmate-primary mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-300">Completing authentication...</p>
      </div>
    </div>
  );
};

const App = () => {
  // Track if status bar has been initialized
  const statusBarInitialized = useRef(false);
  const { toast } = useToast();
  
  // Auto-reconnect to wallet devices when app starts
  useEffect(() => {
    const reconnectWalletDevices = async () => {
      try {
        // Check if auto-reconnect is enabled and user has an active Pro subscription
        if (!bluetoothWalletService.autoReconnectEnabled) return;
        if (!localStorage.getItem('fin_mate_token')) return;

        try {
          const sub = await subscriptionAPI.getStatus();
          if (!sub?.isSubscribed) return;
        } catch {
          return;
        }
        
        // Show reconnecting toast
        const reconnectingToast = toast({
          title: "Reconnecting to wallet devices...",
          description: "Please wait while we reconnect to your wallet devices.",
          duration: 10000, // 10 seconds
        });
        
        // Attempt to reconnect
        const result = await bluetoothWalletService.autoReconnectDevices();
        
        // Dismiss the reconnecting toast
        if (reconnectingToast && reconnectingToast.dismiss) {
          reconnectingToast.dismiss();
        }
        
        // Show result toast
        if (result.success) {
          toast({
            title: "Wallet devices reconnected",
            description: result.message,
            variant: "default",
          });
        } else if (result.results && result.results.length > 0) {
          // Some devices failed to reconnect
          toast({
            title: "Some wallet devices couldn't reconnect",
            description: result.message,
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error auto-reconnecting to wallet devices:", error);
      }
    };

    // Run auto-reconnect after a short delay to ensure app is fully loaded
    const timer = setTimeout(() => {
      reconnectWalletDevices();
    }, 2000);

    return () => clearTimeout(timer);
  }, [toast]);
        
  // Initialize Capacitor when running on native platform
  useEffect(() => {
    if (isNative()) {
      initializeApp();
      
      // Initialize status bar for Android only once during app startup
      if (!statusBarInitialized.current) {
        console.log('Initializing status bar (first time only)');
        statusBarService.initialize();
        statusBarInitialized.current = true;
      }
      
      // Set up deep link handler for authentication
      CapacitorApp.addListener('appUrlOpen', (data) => {
        const url = new URL(data.url);
        
        // Handle auth callback deep links
        if (url.host === 'auth') {
          const path = url.pathname.split('/')[1]; // Get the path after /auth/
          
          if (path === 'callback') {
            // Extract query parameters
            const params = {};
            url.searchParams.forEach((value, key) => {
              params[key] = value;
            });
            
            // Store auth data in localStorage for the auth context to handle
            if (params.token && params.id && params.email) {
              const user = {
                id: params.id,
                email: params.email,
                name: decodeURIComponent(params.name || ''),
                firstName: decodeURIComponent(params.name || '').split(" ")[0] || "",
                lastName: decodeURIComponent(params.name || '').split(" ").slice(1).join(" ") || "",
                avatar: params.avatar ? decodeURIComponent(params.avatar) : null,
              };
              
              localStorage.setItem('fin_mate_token', params.token);
              localStorage.setItem('user', JSON.stringify(user));
              
              // Navigate to dashboard
              window.location.href = '/dashboard';
            }
          } else if (path === 'phone-verification') {
            // Handle phone verification deep links
            const authData = url.searchParams.get('authData');
            if (authData) {
              window.location.href = `/auth/phone-verification?authData=${authData}`;
            }
          }
        }
      });
    }
  }, []);

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ThemeProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <AndroidSplashScreen />
              <AndroidStatusBarManager />
              <AndroidRouteHandler>
                <Routes>
                  {/* Public routes */}
                  <Route path="/" element={<Landing />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/verify-otp" element={<VerifyOTP />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/auth/phone-verification" element={<PhoneVerification />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />

                  {/* Protected routes */}
                  <Route path="/dashboard" element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  } />
                  <Route path="/accounts" element={
                    <ProtectedRoute>
                      <Accounts />
                    </ProtectedRoute>
                  } />
                  <Route path="/transactions" element={
                    <ProtectedRoute>
                      <Transactions />
                    </ProtectedRoute>
                  } />
                  
                  {/* Bachelor House Management Routes */}
                  <Route path="/houses" element={
                    <ProtectedRoute>
                      <Houses />
                    </ProtectedRoute>
                  } />
                  <Route path="/houses/:id" element={
                    <ProtectedRoute>
                      <HouseDetail />
                    </ProtectedRoute>
                  } />
                  <Route path="/houses/:id/expenses" element={
                    <ProtectedRoute>
                      <HouseExpenses />
                    </ProtectedRoute>
                  } />
                  <Route path="/houses/:id/meal-attendance" element={
                    <ProtectedRoute>
                      <MealAttendance />
                    </ProtectedRoute>
                  } />
                  <Route path="/houses/:id/balance" element={
                    <ProtectedRoute>
                      <HouseBalance />
                    </ProtectedRoute>
                  } />
                  
                  {/* Feature-flagged routes */}
                  <Route path="/budgets" element={
                    <ProtectedRoute>
                      <Budgets />
                    </ProtectedRoute>
                  } />
                  <Route path="/goals" element={
                    <ProtectedRoute>
                      <Goals />
                    </ProtectedRoute>
                  } />
                  <Route path="/analytics" element={
                    <ProtectedRoute>
                      <Analytics />
                    </ProtectedRoute>
                  } />
                  
                  <Route path="/settings" element={
                    <ProtectedRoute>
                      <Settings />
                    </ProtectedRoute>
                  } />

                  {/* FinmateAI Route */}
                  <Route path="/finmate-ai" element={
                    <ProtectedRoute>
                      <FinmateAI />
                    </ProtectedRoute>
                  } />

                  {/* Profile Route */}
                  <Route path="/profile" element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  } />

                  {/* Catch-all route for 404 */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AndroidRouteHandler>
            </TooltipProvider>
          </ThemeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  );
};

export default App;
