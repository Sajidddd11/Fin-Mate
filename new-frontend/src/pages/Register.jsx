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
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="h-12 w-12 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-xl flex items-center justify-center mx-auto mb-4">
              <DollarSign className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Join Fin‑Mate</h1>
            <p className="text-gray-600 mt-2">Create your account</p>
          </div>

          {/* Register Form */}
          <GlassCard variant="premium" className="py-8 px-6">
            <form onSubmit={formik.handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="firstName" className="block text-sm font-medium text-gray-700">
                    First Name
                  </label>
                  <Input
                    id="firstName"
                    type="text"
                    {...formik.getFieldProps("firstName")}
                    disabled={isLoading}
                  />
                  {formik.touched.firstName && formik.errors.firstName && (
                    <p className="text-sm text-red-500 mt-1">{formik.errors.firstName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="lastName" className="block text-sm font-medium text-gray-700">
                    Last Name
                  </label>
                  <Input
                    id="lastName"
                    type="text"
                    {...formik.getFieldProps("lastName")}
                    disabled={isLoading}
                  />
                  {formik.touched.lastName && formik.errors.lastName && (
                    <p className="text-sm text-red-500 mt-1">{formik.errors.lastName}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  {...formik.getFieldProps("email")}
                  disabled={isLoading}
                />
                {formik.touched.email && formik.errors.email && (
                  <p className="text-sm text-red-500 mt-1">{formik.errors.email}</p>
                )}
              </div>

              <div>
                <Label htmlFor="phoneNumber" className="block text-sm font-medium text-gray-700">
                  Phone Number
                </Label>
                <div className="flex">
                  <div className="flex items-center bg-gray-100 border border-gray-300 rounded-l-md px-3">
                    <Phone className="h-4 w-4 text-gray-500 mr-1" />
                    <span className="text-sm text-gray-500">+88</span>
                  </div>
                  <Input
                    id="phoneNumber"
                    type="text"
                    placeholder="01XXXXXXXXX"
                    className="rounded-l-none"
                    {...formik.getFieldProps("phoneNumber")}
                    disabled={isLoading}
                  />
                </div>
                {formik.touched.phoneNumber && formik.errors.phoneNumber && (
                  <p className="text-sm text-red-500 mt-1">{formik.errors.phoneNumber}</p>
                )}
                <p className="text-xs text-gray-500 mt-1">
                  Enter your 11-digit Bangladesh phone number starting with '01'
                </p>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                  Password
                </label>
                <Input
                  id="password"
                  type="password"
                  {...formik.getFieldProps("password")}
                  disabled={isLoading}
                />
                {formik.touched.password && formik.errors.password && (
                  <p className="text-sm text-red-500 mt-1">{formik.errors.password}</p>
                )}
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  {...formik.getFieldProps("confirmPassword")}
                  disabled={isLoading}
                />
                {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                  <p className="text-sm text-red-500 mt-1">{formik.errors.confirmPassword}</p>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Creating account..." : "Sign Up"}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-gray-600">
              Already have an account?{" "}
              <Link to="/auth" className="text-finmate-primary hover:underline">
                Sign in
              </Link>
            </div>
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

export default Register;
