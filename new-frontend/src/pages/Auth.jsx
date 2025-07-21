import React, { useState, useEffect } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { DollarSign, Lock, Mail, Eye, AlertCircle } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthContext } from "@/contexts/AuthContext";
import { StatusModal } from "@/components/modals/StatusModal";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";

const Auth = () => {
  const { login, googleLogin, isLoading } = useAuthContext();
  const navigate = useNavigate();
  const location = useLocation();

  const [modal, setModal] = useState({
    open: false,
    type: "success",
    title: "",
    description: "",
  });
  
  // Check for error message in location state (from callback redirect)
  const [error, setError] = useState(location.state?.error || null);
  
  // Clear error when component unmounts or location changes
  useEffect(() => {
    if (location.state?.error) {
      setError(location.state.error);
      // Clear the location state to prevent showing the error again on refresh
      window.history.replaceState({}, document.title);
    }
    
    return () => setError(null);
  }, [location]);

  const formik = useFormik({
    initialValues: {
      email: "",
      password: "",
    },
    validationSchema: Yup.object({
      email: Yup.string().email("Invalid email").required("Required"),
      password: Yup.string().min(6, "At least 6 characters").required("Required"),
    }),
    onSubmit: async (values) => {
      try {
        await login(values);
        setModal({
          open: true,
          type: "success",
          title: "Login Successful",
          description: "Redirecting to your dashboard...",
        });
        setTimeout(() => navigate("/dashboard"), 1500);
      } catch (err) {
        setModal({
          open: true,
          type: "error",
          title: "Login Failed",
          description: err?.message || "Invalid credentials",
        });
      }
    },
  });

  const handleGoogleLogin = async () => {
    try {
      await googleLogin();
      // The redirect will be handled by the googleLogin function
    } catch (err) {
      setModal({
        open: true,
        type: "error",
        title: "Google Login Failed",
        description: err?.message || "Failed to authenticate with Google",
      });
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="h-12 w-12 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Welcome to Fin‑Mate</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Sign in to your account</p>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4 mr-2" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Login Form */}
          <GlassCard variant="premium" className="py-8 px-6">
            <form onSubmit={formik.handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  {...formik.getFieldProps("email")}
                  disabled={isLoading}
                />
                {formik.touched.email && formik.errors.email && (
                  <p className="text-sm text-red-500 dark:text-red-400 mt-1">{formik.errors.email}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  {...formik.getFieldProps("password")}
                  disabled={isLoading}
                />
                {formik.touched.password && formik.errors.password && (
                  <p className="text-sm text-red-500 dark:text-red-400 mt-1">{formik.errors.password}</p>
                )}
                <div className="flex justify-end mt-1">
                  <Link to="/forgot-password" className="text-xs text-finmate-primary hover:underline dark:text-finmate-primary/90">
                    Forgot password?
                  </Link>
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="mt-6 relative">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-gray-800 px-2 text-gray-500 dark:text-gray-400">Or continue with</span>
              </div>
            </div>

            <div className="mt-6">
              <Button 
                type="button" 
                variant="outline" 
                className="w-full flex items-center justify-center"
                onClick={handleGoogleLogin}
                disabled={isLoading}
              >
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                Sign in with Google
              </Button>
            </div>

            <div className="mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
              Don't have an account?{" "}
              <Link to="/register" className="text-finmate-primary hover:underline dark:text-finmate-primary/90">
                Sign up
              </Link>
            </div>
          </GlassCard>

          <div className="text-center mt-6">
            <Button variant="outline" className="w-full" asChild>
              <Link to="/">
                <Eye className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* ✅ Success/Fail Modal */}
      <StatusModal
        open={modal.open}
        onOpenChange={(open) => setModal((prev) => ({ ...prev, open }))}
        type={modal.type}
        title={modal.title}
        description={modal.description}
      />
    </>
  );
};

export default Auth;
