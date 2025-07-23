import React, { useState } from "react";
import { useFormik } from "formik";
import * as Yup from "yup";
import { Link, useNavigate } from "react-router-dom";
import { DollarSign, Phone } from "lucide-react";

import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusModal } from "@/components/modals/StatusModal";
import { useAuthContext } from "@/contexts/AuthContext";
import { Label } from "@/components/ui/label";

const Register = () => {
  const { register, isLoading } = useAuthContext();
  const navigate = useNavigate();

  const [modal, setModal] = useState({
    open: false,
    type: "success", // or "error"
    title: "",
    description: "",
  });

  const formik = useFormik({
    initialValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
    },
    validationSchema: Yup.object({
      firstName: Yup.string().required("First name is required"),
      lastName: Yup.string().required("Last name is required"),
      email: Yup.string().email("Invalid email").required("Email is required"),
      password: Yup.string().min(6, "At least 6 characters").required("Password is required"),
      confirmPassword: Yup.string()
        .oneOf([Yup.ref("password")], "Passwords must match")
        .required("Please confirm your password"),
      phoneNumber: Yup.string()
        .matches(/^01[0-9]{9}$/, "Phone number must be 11 digits starting with '01'")
        .required("Phone number is required"),
    }),
    onSubmit: async (values) => {
      try {
        // Format phone number with Bangladesh country code
        const formattedPhoneNumber = `+88${values.phoneNumber}`;
        
        const response = await register({
          name: `${values.firstName} ${values.lastName}`,
          email: values.email,
          password: values.password,
          phoneNumber: formattedPhoneNumber,
        });
        
        // The register function now redirects to OTP page, so we don't need to do anything else here
        setModal({
          open: true,
          type: "success",
          title: "Verification Required",
          description: "Please check your phone for a verification code.",
        });
      } catch (err) {
        setModal({
          open: true,
          type: "error",
          title: "Registration Failed",
          description: err?.message || "An unexpected error occurred.",
        });
      }
    },
  });

  return (
    <>
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#3B4CCA] via-white to-white dark:from-[#232a4d] dark:via-gray-900 dark:to-gray-900 p-0">
        <div className="w-full max-w-4xl mx-auto rounded-2xl shadow-lg overflow-hidden flex flex-col md:flex-row border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/90">
          {/* Left Side: Registration Form */}
          <div className="w-full md:w-1/2 flex flex-col justify-center p-4 md:p-8 bg-white dark:bg-gray-900">
            {/* Mobile Logo+Name */}
            <div className="flex md:hidden items-center justify-center gap-2 mb-4">
              <div className="h-10 w-10 bg-[#3B4CCA] rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <span className="font-bold text-lg tracking-wide text-[#3B4CCA] dark:text-white">Fin-Mate</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-4 text-center">Create your account</h1>
            <GlassCard variant="premium" className="py-4 px-3 bg-white dark:bg-gray-900/80 border border-gray-100 dark:border-gray-700">
              <form onSubmit={formik.handleSubmit} className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="firstName" className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">
                      First Name
                    </label>
                    <Input
                      id="firstName"
                      type="text"
                      {...formik.getFieldProps("firstName")}
                      disabled={isLoading}
                      className="dark:bg-gray-800 dark:text-white dark:border-gray-700 h-9 text-sm"
                    />
                    {formik.touched.firstName && formik.errors.firstName && (
                      <p className="text-xs text-red-500 mt-1">{formik.errors.firstName}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="lastName" className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">
                      Last Name
                    </label>
                    <Input
                      id="lastName"
                      type="text"
                      {...formik.getFieldProps("lastName")}
                      disabled={isLoading}
                      className="dark:bg-gray-800 dark:text-white dark:border-gray-700 h-9 text-sm"
                    />
                    {formik.touched.lastName && formik.errors.lastName && (
                      <p className="text-xs text-red-500 mt-1">{formik.errors.lastName}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Email Address
                  </label>
                  <Input
                    id="email"
                    type="email"
                    {...formik.getFieldProps("email")}
                    disabled={isLoading}
                    className="dark:bg-gray-800 dark:text-white dark:border-gray-700 h-9 text-sm"
                  />
                  {formik.touched.email && formik.errors.email && (
                    <p className="text-xs text-red-500 mt-1">{formik.errors.email}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="phoneNumber" className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Phone Number
                  </Label>
                  <div className="flex">
                    <div className="flex items-center bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-l-md px-2 h-9">
                      <Phone className="h-4 w-4 text-gray-500 dark:text-gray-400 mr-1" />
                      <span className="text-xs text-gray-500 dark:text-gray-400">+88</span>
                    </div>
                    <Input
                      id="phoneNumber"
                      type="text"
                      placeholder="01XXXXXXXXX"
                      className="rounded-l-none dark:bg-gray-800 dark:text-white dark:border-gray-700 h-9 text-sm"
                      {...formik.getFieldProps("phoneNumber")}
                      disabled={isLoading}
                    />
                  </div>
                  {formik.touched.phoneNumber && formik.errors.phoneNumber && (
                    <p className="text-xs text-red-500 mt-1">{formik.errors.phoneNumber}</p>
                  )}
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    Enter your 11-digit Bangladesh phone number starting with '01'
                  </p>
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Password
                  </label>
                  <Input
                    id="password"
                    type="password"
                    {...formik.getFieldProps("password")}
                    disabled={isLoading}
                    className="dark:bg-gray-800 dark:text-white dark:border-gray-700 h-9 text-sm"
                  />
                  {formik.touched.password && formik.errors.password && (
                    <p className="text-xs text-red-500 mt-1">{formik.errors.password}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-medium text-gray-700 dark:text-gray-200 mb-1">
                    Confirm Password
                  </label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    {...formik.getFieldProps("confirmPassword")}
                    disabled={isLoading}
                    className="dark:bg-gray-800 dark:text-white dark:border-gray-700 h-9 text-sm"
                  />
                  {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                    <p className="text-xs text-red-500 mt-1">{formik.errors.confirmPassword}</p>
                  )}
                </div>

                <Button type="submit" className="w-full bg-[#3B4CCA] hover:bg-[#2c388f] text-white font-semibold rounded-full py-2 mt-2 h-10 text-sm" disabled={isLoading}>
                  {isLoading ? "Creating account..." : "Sign Up"}
                </Button>
              </form>
              <div className="mt-4 text-center text-xs text-gray-600 dark:text-gray-300">
                Already have an account?{" "}
                <Link to="/auth" className="text-[#3B4CCA] border border-[#3B4CCA] hover:bg-[#3B4CCA] hover:text-white dark:hover:bg-[#232a4d] font-semibold rounded-full px-3 py-1 transition-colors">
                  Sign in
                </Link>
              </div>
            </GlassCard>
          </div>

          {/* Right Side: Illustration and Welcome */}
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
              <div className="mb-6">
                <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="60" cy="60" r="60" fill="#fff" fillOpacity="0.08" />
                  <circle cx="60" cy="60" r="48" fill="#fff" fillOpacity="0.12" />
                  <circle cx="60" cy="60" r="36" fill="#fff" fillOpacity="0.18" />
                  <text x="50%" y="54%" textAnchor="middle" fill="#fff" fontSize="40" fontWeight="bold" dy=".3em">🚀</text>
                </svg>
              </div>
              <h2 className="text-2xl font-bold mb-2 text-white">Welcome to Fin‑Mate</h2>
              <p className="text-white/80 mb-6">Create your account and join the journey!</p>
              <div className="flex gap-2 justify-center mt-4">
                <span className="w-3 h-3 rounded-full bg-white/80 block" />
                <span className="w-3 h-3 rounded-full bg-white/40 block" />
                <span className="w-3 h-3 rounded-full bg-white/40 block" />
              </div>
            </div>
          </div>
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

export default Register;
