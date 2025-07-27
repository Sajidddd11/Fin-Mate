import React, { useState, useEffect } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useNavigate, useLocation } from "react-router-dom";
import { DollarSign, Phone } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusModal } from "@/components/modals/StatusModal";
import { useAuthContext } from "@/contexts/AuthContext";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api";

const VerifyOTP = () => {
  const { verifyOTP, resendOTP, isLoading } = useAuthContext();
  const navigate = useNavigate();
  const location = useLocation();
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  // Get registration data and phone number from URL params
  const searchParams = new URLSearchParams(location.search);
  const registrationData = searchParams.get('registrationData');
  const phoneNumber = searchParams.get('phoneNumber');
  const isGoogleAuth = searchParams.get('googleAuth') === 'true';
  const googleAuthData = searchParams.get('authData');
  
  console.log("VerifyOTP component loaded with:", {
    registrationData: registrationData ? `${registrationData.substring(0, 20)}...` : null,
    phoneNumber,
    isGoogleAuth,
    googleAuthData: googleAuthData ? `${googleAuthData.substring(0, 20)}...` : null,
    verifyOTP: typeof verifyOTP,
    resendOTP: typeof resendOTP
  });
  
  // Redirect to register page if no registration data
  useEffect(() => {
    if (!registrationData && !googleAuthData) {
      console.log("No registration data or Google auth data found, redirecting to register page");
      navigate('/register');
    }
  }, [registrationData, googleAuthData, navigate]);
  
  // Countdown timer for resend button
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const [modal, setModal] = useState({
    open: false,
    type: "success", // or "error"
    title: "",
    description: "",
  });

  const formik = useFormik({
    initialValues: {
      otpCode: "",
    },
    validationSchema: Yup.object({
      otpCode: Yup.string()
        .matches(/^\d{6}$/, "OTP must be 6 digits")
        .required("OTP is required"),
    }),
    onSubmit: async (values) => {
      // Direct API call instead of using context
      try {
        const endpoint = isGoogleAuth ? "/auth/google/complete-registration" : "/auth/verify-and-register";
        const payload = isGoogleAuth 
          ? {
              phoneNumber: phoneNumber,
              otpCode: values.otpCode,
              googleAuthData: googleAuthData
            }
          : {
              phoneNumber: phoneNumber,
              otpCode: values.otpCode,
              registrationData: registrationData
            };
            
        console.log(`Submitting to ${endpoint} with:`, {
          phoneNumber,
          otpCode: values.otpCode,
          registrationData: registrationData ? "provided" : "not provided",
          googleAuthData: googleAuthData ? "provided" : "not provided"
        });
        
        const response = await apiClient.post(endpoint, payload);
        console.log("API Response:", response);
        
        if (response.success === false) {
          throw new Error(response.message || "Verification failed");
        }
        
        if (response.token) {
          // Save token and user data
          apiClient.setToken(response.token);
          localStorage.setItem("user", JSON.stringify({
            id: response.id,
            email: response.email,
            name: response.name,
            phoneNumber: response.phoneNumber
          }));
          
          // Show success message
          setModal({
            open: true,
            type: "success",
            title: "Phone Verified!",
            description: "Your account has been created successfully. Redirecting to dashboard..."
          });
          
          // Redirect to dashboard after delay
          setTimeout(() => {
            window.location.href = "/dashboard";
          }, 1500);
        } else {
          throw new Error("No token received from server");
        }
      } catch (error) {
        console.error("Verification error:", error);
        
        // Show error message
        setModal({
          open: true,
          type: "error",
          title: "Verification Failed",
          description: error.message || "Invalid verification code. Please try again."
        });
        
        // Clear the OTP field
        formik.setFieldValue("otpCode", "");
      }
    }
  });
  
  const handleResendOTP = async () => {
    try {
      console.log("Resending OTP with:", {
        phoneNumber,
        isGoogleAuth,
        registrationData: registrationData ? `${registrationData.substring(0, 20)}...` : null,
        googleAuthData: googleAuthData ? `${googleAuthData.substring(0, 20)}...` : null
      });
      
      let endpoint, payload;
      
      if (isGoogleAuth && googleAuthData) {
        endpoint = "/auth/google/phone-verification";
        payload = { phoneNumber, googleAuthData };
      } else {
        endpoint = "/auth/register";
        payload = { phoneNumber, registrationData, resendOTP: true };
      }
      
      const response = await apiClient.post(endpoint, payload);
      console.log("Resend OTP response:", response);
      
      setCountdown(60);
      setCanResend(false);
      setModal({
        open: true,
        type: "success",
        title: "OTP Resent",
        description: "A new verification code has been sent to your phone.",
      });
    } catch (err) {
      console.error("Resend OTP error:", err);
      setModal({
        open: true,
        type: "error",
        title: "Failed to Resend OTP",
        description: err?.message || "An unexpected error occurred.",
      });
    }
  };

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="h-12 w-12 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Verify Your Phone</h1>
            <p className="text-gray-600 dark:text-gray-300 mt-2">Enter the verification code sent to your phone</p>
          </div>

          {/* OTP Form */}
          <GlassCard variant="premium" className="py-8 px-6 dark:bg-gray-800/50 dark:border-gray-700">
            <div className="text-center mb-6">
              <div className="flex items-center justify-center mb-2">
                <Phone className="h-5 w-5 text-finmate-primary mr-2" />
                <span className="text-sm font-medium text-gray-900 dark:text-white">{phoneNumber}</span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                We've sent a 6-digit verification code to your phone
              </p>
            </div>
            
            <form onSubmit={formik.handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="otpCode" className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Verification Code
                </Label>
                <Input
                  id="otpCode"
                  type="text"
                  placeholder="Enter 6-digit code"
                  className="text-center text-xl tracking-widest dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                  maxLength={6}
                  {...formik.getFieldProps("otpCode")}
                  disabled={isLoading}
                />
                {formik.touched.otpCode && formik.errors.otpCode && (
                  <p className="text-sm text-red-500 dark:text-red-400 mt-1">{formik.errors.otpCode}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Verifying..." : "Verify Phone Number"}
              </Button>
              
              <div className="text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                  Didn't receive the code?
                </p>
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={handleResendOTP}
                  disabled={!canResend || isLoading}
                  className="text-finmate-primary hover:text-finmate-secondary dark:text-finmate-primary dark:hover:text-finmate-secondary"
                >
                  {canResend ? "Resend Code" : `Resend in ${countdown}s`}
                </Button>
              </div>
            </form>
          </GlassCard>
        </div>
      </div>

      {/* Status Modal */}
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

export default VerifyOTP; 