import React, { useState, useEffect } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useNavigate, useLocation } from "react-router-dom";
import { DollarSign, Phone } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusModal } from "@/components/modals/StatusModal";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api";

const PhoneVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  
  // Get auth data from URL params
  const searchParams = new URLSearchParams(location.search);
  const authData = searchParams.get('authData');
  
  console.log("PhoneVerification component loaded with authData:", 
    authData ? `${authData.substring(0, 20)}...` : null);
  
  // Redirect to login page if no auth data
  useEffect(() => {
    if (!authData) {
      console.log("No auth data found, redirecting to login page");
      navigate('/auth');
    }
  }, [authData, navigate]);

  const [modal, setModal] = useState({
    open: false,
    type: "success",
    title: "",
    description: "",
  });

  const formik = useFormik({
    initialValues: {
      phoneNumber: "+880",
    },
    validationSchema: Yup.object({
      phoneNumber: Yup.string()
        .matches(/^\+8801\d{9}$/, "Phone number must be a valid Bangladesh number (+8801XXXXXXXXX)")
        .required("Phone number is required"),
    }),
    onSubmit: async (values) => {
      try {
        setIsLoading(true);
        console.log("Submitting phone verification with:", {
          phoneNumber: values.phoneNumber,
          authData: authData ? `${authData.substring(0, 20)}...` : null
        });
        
        const response = await apiClient.post("/auth/google/phone-verification", {
          phoneNumber: values.phoneNumber,
          googleAuthData: authData
        });
        
        console.log("Phone verification response:", response);
        
        // Show success message
        setModal({
          open: true,
          type: "success",
          title: "Verification Code Sent!",
          description: "Please check your phone for the verification code."
        });
        
        // Redirect to OTP verification page
        setTimeout(() => {
          navigate(`/verify-otp?phoneNumber=${encodeURIComponent(values.phoneNumber)}&googleAuth=true&authData=${encodeURIComponent(authData)}`);
        }, 1500);
      } catch (error) {
        console.error("Phone verification error:", error);
        
        // Show error message
        setModal({
          open: true,
          type: "error",
          title: "Verification Failed",
          description: error.message || "Failed to send verification code. Please try again."
        });
      } finally {
        setIsLoading(false);
      }
    }
  });

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="h-12 w-12 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Verify Your Phone</h1>
            <p className="text-gray-600 mt-2">Please enter your phone number to complete registration</p>
          </div>

          {/* Phone Form */}
          <GlassCard variant="premium" className="py-8 px-6">
            <div className="text-center mb-6">
              <div className="flex items-center justify-center mb-2">
                <Phone className="h-5 w-5 text-finmate-primary mr-2" />
                <span className="text-sm font-medium">Phone Verification</span>
              </div>
              <p className="text-sm text-gray-500">
                We'll send a verification code to your phone number
              </p>
            </div>
            
            <form onSubmit={formik.handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700">
                  Phone Number
                </Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="+8801XXXXXXXXX"
                  {...formik.getFieldProps("phoneNumber")}
                  disabled={isLoading}
                />
                {formik.touched.phoneNumber && formik.errors.phoneNumber && (
                  <p className="text-sm text-red-500 mt-1">{formik.errors.phoneNumber}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Enter a valid Bangladesh number with +88 prefix
                </p>
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Sending..." : "Send Verification Code"}
              </Button>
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

export default PhoneVerification; 