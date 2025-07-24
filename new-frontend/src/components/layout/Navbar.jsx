import React, { useState } from "react";
import { Bell, Search, User, Menu, DollarSign } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Capacitor } from '@capacitor/core';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationBar } from "./NotificationBar";
import { ThemeToggle } from "@/components/ui/theme-toggle";

import { useAuth } from "@/hooks/useApi"; // Adjust path if needed

export const Navbar = ({ isMobileDrawerOpen, setIsMobileDrawerOpen }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth(); // Dynamic auth values
  
  // Check if running on Android
  const isAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  
  // Debug logging
  console.log('Navbar render:', { isAndroid, platform: Capacitor.getPlatform() });

  const handleLogout = () => {
    logout();           // Clears auth state (e.g., token, user)
    navigate("/auth");  // Redirects to login/auth page
  };

  const toggleMobileDrawer = () => {
    setIsMobileDrawerOpen(!isMobileDrawerOpen);
  };

  if (!user) return null; // Hide navbar if not authenticated (optional)

  return (
    <nav 
      className="bg-white/90 dark:bg-gray-900/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-800 sticky top-0 z-[9999]"
      style={{ 
        height: isAndroid ? '88px' : '64px',
        position: 'sticky',
        top: '0px',
        paddingTop: isAndroid ? '24px' : '0px',
        paddingBottom: isAndroid ? '16px' : '0px',
        zIndex: 9999,
        transform: 'translateZ(0)',
        WebkitTransform: 'translateZ(0)',
        WebkitSticky: 'top'
      }}
    >
      <div className="flex items-center justify-between h-16 px-4 md:px-6">
        {/* Logo and Brand */}
        <div className="flex items-center space-x-4">
          <Button 
            variant="ghost" 
            size="default" 
            className="lg:hidden p-3 hover:bg-gray-100 dark:hover:bg-gray-900 dark:text-white"
            onClick={toggleMobileDrawer}
          >
            <Menu className="h-7 w-7 text-gray-900 dark:text-white" />
          </Button>
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 bg-gradient-to-br from-finmate-primary to-finmate-secondary rounded-lg flex items-center justify-center">
              <DollarSign className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-xl text-gray-900 dark:text-gray-100">Fin‑Mate</span>
          </div>
        </div>

        {/* Search Bar */}
        <div className="hidden md:block flex-1 max-w-md mx-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search transactions, categories..."
              className="pl-10 bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 focus:bg-white dark:focus:bg-gray-900"
            />
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center space-x-3">
          {/* Theme Toggle */}
          <ThemeToggle className="hidden md:flex " />
          
          {/* Notifications */}
          {/* <NotificationBar /> */}

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={user?.image || user?.photoURL || user?.avatar || user?.avatar_url || "/placeholder-avatar.jpg"} alt={user?.name} />
                  <AvatarFallback className="bg-finmate-primary text-white">
                    {user?.name?.[0]?.toUpperCase() || "U"}
                  </AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-56"
              align="end"
              forceMount
              style={{
                zIndex: 9999, // Use a very high z-index
                position: "fixed", // Ensure it's above all stacking contexts
                top: "0px", // Adjust as needed to match your navbar height
                right: "16px", // Adjust as needed for alignment
                boxShadow: "0 8px 32px rgba(0,0,0,0.18)", // Optional: stronger shadow for visibility
              }}
            >
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name || "User"}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.email}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={() => navigate("/profile")} 
                className="cursor-pointer"
              >
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => navigate("/settings")} 
                className="cursor-pointer"
              >
                Settings
              </DropdownMenuItem>
              {/* <DropdownMenuItem onClick={() => navigate("/support")}>Support</DropdownMenuItem> */}
              <DropdownMenuSeparator />
              <DropdownMenuItem 
                onClick={handleLogout} 
                className="cursor-pointer"
              >
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
};
