import React from "react";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { MobileNavigation } from "./MobileNavigation";
import { cn } from "@/lib/utils";

export const ResponsiveLayout = ({
  children,
  showSidebar = true,
  className,
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 dark:from-gray-900 dark:via-gray-950 dark:to-gray-900">
      <Navbar />

      <div className="flex">
        {/* Desktop Sidebar */}
        {showSidebar && <Sidebar />}

        {/* Main Content */}
        <main
          className={cn(
            "flex-1 transition-all duration-300 w-full",
            "pb-24 md:pb-6", // Increased bottom padding for mobile nav
            showSidebar ? "md:ml-64" : "md:ml-0",
            className,
          )}
        >
          <div className="p-3 sm:p-4 md:p-6 w-full max-w-full overflow-hidden mx-auto">
            <div className="max-w-7xl mx-auto w-full">{children}</div>
          </div>
        </main>
      </div>

      {/* Mobile Navigation */}
      <MobileNavigation />
    </div>
  );
};
