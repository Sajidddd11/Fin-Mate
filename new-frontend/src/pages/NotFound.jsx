import React from "react";
import { Link } from "react-router-dom";
import { DollarSign, Home, ArrowLeft, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900 flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        {/* Logo */}
        <div className="mb-8">
          <div className="h-16 w-16 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-2xl flex items-center justify-center mx-auto mb-4">
            <DollarSign className="h-9 w-9 text-white" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Fin‑Mate</h1>
        </div>

        <GlassCard variant="premium" className="text-center py-12">
          <div className="text-8xl font-bold text-finmate-primary mb-4">
            404
          </div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4">
            Page Not Found
          </h2>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            Oops! The page you're looking for seems to have gone missing. Let's
            get you back to managing your finances.
          </p>

          <div className="space-y-4">
            <Button
              className="w-full bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              asChild
            >
              <Link to="/dashboard">
                <Home className="h-4 w-4 mr-2" />
                Go to Dashboard
              </Link>
            </Button>

            <div className="flex space-x-3">
              <Button variant="outline" className="flex-1" asChild>
                <Link to="/">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Home
                </Link>
              </Button>
              <Button variant="outline" className="flex-1" asChild>
                <Link to="/transactions">
                  <Search className="h-4 w-4 mr-2" />
                  Transactions
                </Link>
              </Button>
            </div>
          </div>
        </GlassCard>

        <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
          If you believe this is an error, please{" "}
          <Link to="/settings" className="text-finmate-primary hover:underline">
            contact support
          </Link>
        </p>
      </div>
    </div>
  );
};

export default NotFound;
