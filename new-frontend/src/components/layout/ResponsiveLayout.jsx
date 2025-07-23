import React, { useState } from "react";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { MobileNavigation } from "./MobileNavigation";
import { MobileDrawer } from "./MobileDrawer";
import { cn } from "@/lib/utils";
import { useStatusBar } from "@/hooks/useStatusBar";
import { Capacitor } from '@capacitor/core';

export const ResponsiveLayout = ({
  children,
  showSidebar = true,
  className,
}) => {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  
  // Initialize status bar management
  useStatusBar();
  
  // Check if running on Android
  const isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-50 to-blue-200 dark:bg-gradient-to-tl dark:from-blue-950 dark:via-gray-900 dark:to-gray-900">
      <Navbar 
        isMobileDrawerOpen={isMobileDrawerOpen}
        setIsMobileDrawerOpen={setIsMobileDrawerOpen}
      />

      <div className="flex">
        {/* Desktop Sidebar */}
        {showSidebar && <Sidebar />}

        {/* Main Content */}
        <main
          className={cn(
            "flex-1 transition-all duration-300 w-full",
            "pb-24 md:pb-6 ", // Increased bottom padding for mobile nav
            showSidebar ? "md:ml-64" : "md:ml-0",
            className,
          )}
          style={{ 
            marginTop: 0,
            paddingTop: 0
          }}
        >
          <div className="p-3 sm:p-4 md:p-6 w-full max-w-full overflow-hidden mx-auto">
            <div className="max-w-7xl mx-auto w-full">{children}</div>
          </div>
        </main>
      </div>

      {/* Mobile Navigation */}
      <MobileNavigation />

      {/* Mobile Drawer - rendered outside Navbar to avoid z-index issues */}
      <MobileDrawer 
        isOpen={isMobileDrawerOpen} 
        onClose={() => setIsMobileDrawerOpen(false)} 
      />
    </div>
  );
};
