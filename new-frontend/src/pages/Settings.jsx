import React, { useState, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, User, Shield, Bell, Play, X } from "lucide-react";
import { BankSmsSettings } from "@/components/settings/BankSmsSettings";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

import { bluetoothWalletService } from "@/services/bluetooth-wallet-service";

const VideoTutorialModal = ({ isOpen, onClose, videoId, title }) => {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute -mt-5 inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      

      <div className="relative z-10">

        <div className="relative bg-[#181C23] rounded-2xl shadow-2xl border border-gray-700 overflow-hidden" style={{ width: 360, maxWidth: "90vw" }}>

          <div className="flex items-center px-3 py-2 bg-[#23272F] border-b border-gray-700">
            <div className="flex space-x-1 mr-2">
              <span className="w-2 h-2 rounded-full bg-red-400 inline-block"></span>
              <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block"></span>
              <span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
            </div>
            
            <span className="ml-2 w-4"></span>
          </div>

          <Button
            onClick={onClose}
            variant="ghost"
            size="sm"
            className="absolute top-2 right-2 z-20 bg-black/60 text-white hover:bg-black/80 shadow-lg"
            style={{ borderRadius: "9999px" }}
          >
            <X className="h-4 w-4" />
          </Button>
          {/* Video */}
          <div className="aspect-[9/16] w-full">
            <iframe
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
              title={title}
              className="w-full h-full rounded-b-2xl"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </div>
  );
};

const VideoTutorialCard = () => {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  
  // You can replace this with your actual YouTube video ID
  const videoId = "-a7osFMLxrM"; // Example video ID 
  
  return (
    <>
      <GlassCard className="overflow-hidden p-0 h-auto border-orange-200 dark:border-orange-800">
        <div className="flex flex-col lg:flex-row min-h-[250px] ">
          {/* Left Section - Video Thumbnail */}
          <div className="lg:w-2/5 relative  bg-gradient-to-r from-black via-gray-900 to-teal-600 p-4 lg:p-2">
            <div className="relative h-full lg:min-h-[180px] flex flex-col justify-center">
              {/* Branding */}
              {/* Main Title */}
              <div className="text-white font-bold text-lg lg:text-xl xl:text-2xl leading-tight mb-3">
                <div>Enable</div>
                <div>Automatic</div>
                <div>Transactions</div>
                <div>iOS Device</div>
              </div>
              
              {/* Play Button */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-12 h-12 lg:w-16 lg:h-16 bg-white rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-110 transition-transform">
                  <Play className="w-5 h-5 lg:w-7 lg:h-7 text-red-500 ml-1" />
                </div>
              </div>
              
            </div>
          </div>
          
          {/* Right Section - Description */}
          <div className="lg:w-3/5 bg-gray-800 p-4 lg:p-6 flex flex-col justify-center rounded-b-md md:rounded-b-none ">
            <h3 className="text-white text-lg lg:text-xl font-bold mb-2">
              Enable Automatic Bank Transactions for iOS Device
            </h3>
            <p className="text-gray-300 text-xs lg:text-sm mb-3 leading-relaxed">
              Set up automatic transaction detection from your bank SMS notifications. 
              This feature will automatically categorize and record your transactions 
              without manual entry.
            </p>
            <button
              onClick={() => setIsVideoOpen(true)}
              className="text-red-400 hover:text-red-300 text-xs lg:text-sm font-medium flex items-center gap-2 w-fit"
            >
              <Play className="w-4 h-4" />
              Click to watch tutorial
            </button>
          </div>
        </div>
      </GlassCard>
      
      <VideoTutorialModal
        isOpen={isVideoOpen}
        onClose={() => setIsVideoOpen(false)}
        videoId={videoId}
        title="Enable Automatic Bank Transactions for iOS Device"
      />
    </>
  );
};

const Settings = () => {
  const [autoReconnectEnabled, setAutoReconnectEnabled] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    // Load auto-reconnect setting
    setAutoReconnectEnabled(bluetoothWalletService.getAutoReconnectSetting());
  }, []);

  const handleAutoReconnectToggle = (enabled) => {
    setAutoReconnectEnabled(enabled);
    bluetoothWalletService.setAutoReconnectSetting(enabled);
    toast({
      title: enabled ? "Auto-reconnect enabled" : "Auto-reconnect disabled",
      description: enabled
        ? "Wallet devices will automatically reconnect when the app starts"
        : "Wallet devices will not automatically reconnect",
    });
  };

  return (
    <ResponsiveLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">
            Settings
          </h1>
          <p className="text-gray-600 mt-1 text-sm sm:text-base">
            Manage your account preferences and connected services
          </p>
        </div>

        {/* Video Tutorial Section */}
        <VideoTutorialCard />

        {false && (
          <GlassCard variant="premium" className="text-center  py-12 sm:py-20">
            <SettingsIcon className="h-12 w-12 sm:h-16 sm:w-16 text-finmate-primary mx-auto mb-4 sm:mb-6" />
            <h3 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-3 sm:mb-4">
              Account Settings
            </h3>
            <p className="text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base px-4">
              Personal information, linked accounts, security preferences,
              notification settings, and data export options.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4 px-4">
              {/* Profile button links to main profile page */}
              <a href="/profile" className="w-full sm:w-auto">
                <Button variant="outline" size="sm" className="w-full sm:w-auto">
                  <User className="h-4 w-4 mr-2" />
                  Profile
                </Button>
              </a>
              {/* Security and Notifications are disabled, show toast on click */}
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                disabled
                onClick={() => window?.toast?.info?.("Security settings coming soon!")}
                style={{ pointerEvents: "auto" }}
                tabIndex={0}
              >
                <Shield className="h-4 w-4 mr-2" />
                Security
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                disabled
                onClick={() => window?.toast?.info?.("Notification settings coming soon!")}
                style={{ pointerEvents: "auto" }}
                tabIndex={0}
              >
                <Bell className="h-4 w-4 mr-2" />
                Notifications
              </Button>
            </div>
          </GlassCard>
        )}

        {/* Wallet Auto-Reconnect Setting */}
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="auto-reconnect">Auto-reconnect wallet devices</Label>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Automatically reconnect to paired wallet devices when the app starts
            </p>
          </div>
          <Switch
            id="auto-reconnect"
            checked={autoReconnectEnabled}
            onCheckedChange={handleAutoReconnectToggle}
          />
        </div>

        {/* Bank SMS Settings */}
        <BankSmsSettings />

        {/* SMS Testing Tool - Removed */}
        {/* <GlassCard>
          <SmsTester />
        </GlassCard> */}
      </div>
    </ResponsiveLayout>
  );
};

export default Settings;
