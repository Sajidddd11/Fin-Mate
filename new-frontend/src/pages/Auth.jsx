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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#3B4CCA] via-white to-white dark:from-[#232a4d] dark:via-gray-900 dark:to-gray-900 p-0">
        <div className="w-full max-w-4xl mx-auto rounded-2xl shadow-lg overflow-hidden flex flex-col md:flex-row border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/90">
          {/* Left Side: Illustration and Welcome */}
          <div className="hidden md:flex flex-col justify-center items-center bg-[#3B4CCA] dark:bg-[#232a4d] text-white w-full md:w-1/2 p-10 relative">
            {/* Logo */}
            <div className="absolute top-8 left-8 flex items-center gap-2">
              <div className="h-10 w-10 bg-white rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-[#3B4CCA]" />
              </div>
              <span className="font-bold text-lg tracking-wide">Fin-Mate</span>
            </div>
            {/* Illustration */}
            <div className="flex-1 flex flex-col justify-center items-center">
              {/* You can replace this with an SVG or image of your choice */}
              <div className="mb-6">
                <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="60" cy="60" r="60" fill="#fff" fillOpacity="0.08" />
                  <circle cx="60" cy="60" r="48" fill="#fff" fillOpacity="0.12" />
                  <circle cx="60" cy="60" r="36" fill="#fff" fillOpacity="0.18" />
                  <text x="50%" y="54%" textAnchor="middle" fill="#fff" fontSize="40" fontWeight="bold" dy=".3em">🚀</text>
                </svg>
              </div>
              <h2 className="text-2xl font-bold mb-2 text-white">Welcome aboard my friend</h2>
              <p className="text-white/80 mb-6">Just a couple of clicks and we start</p>
              <div className="flex gap-2 justify-center mt-4">
                <span className="w-3 h-3 rounded-full bg-white/80 block" />
                <span className="w-3 h-3 rounded-full bg-white/40 block" />
                <span className="w-3 h-3 rounded-full bg-white/40 block" />
              </div>
            </div>
          </div>

          {/* Right Side: Login Form */}
          <div className="w-full md:w-1/2 flex flex-col justify-center p-8 md:p-12 bg-white dark:bg-gray-900">
            {/* Mobile Logo+Name */}
            <div className="flex md:hidden items-center justify-center gap-2 mb-8">
              <div className="h-10 w-10 bg-[#3B4CCA] rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-lg tracking-wide text-[#3B4CCA] dark:text-white">Fin-Mate</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">Welcome</h1>
            {/* Error Alert */}
            {error && (
              <Alert variant="destructive" className="mb-6">
                <AlertCircle className="h-4 w-4 mr-2" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <form onSubmit={formik.handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  {...formik.getFieldProps("email")}
                  disabled={isLoading}
                  className="dark:bg-gray-800 dark:text-white dark:border-gray-700"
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
                  className="dark:bg-gray-800 dark:text-white dark:border-gray-700"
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
              <Button type="submit" className="w-full bg-[#3B4CCA] hover:bg-[#2c388f] text-white font-semibold rounded-full py-2 mt-2" disabled={isLoading}>
                {isLoading ? "Signing in..." : "Log in"}
              </Button>
            </form>
            <div className="flex items-center my-6">
              <Separator className="flex-1" />
              <span className="mx-4 text-xs text-gray-400">or</span>
              <Separator className="flex-1" />
            </div>
            <div className="flex flex-col gap-3">
              <Button 
                type="button" 
                variant="outline" 
                className="w-full flex items-center justify-center border border-gray-300 dark:border-gray-700 rounded-full"
                onClick={handleGoogleLogin}
                disabled={isLoading}
              >
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                </svg>
                Google
              </Button>
              
            </div>
            <div className="flex items-center justify-between mt-6">
              <span className="text-sm text-gray-500 dark:text-gray-400">Have no account yet?</span>
              <Link to="/register" className="text-[#3B4CCA] border border-[#3B4CCA] hover:bg-[#3B4CCA] hover:text-white dark:hover:bg-[#232a4d] font-semibold rounded-full px-4 py-1 transition-colors">
                Registration
              </Link>
            </div>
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
