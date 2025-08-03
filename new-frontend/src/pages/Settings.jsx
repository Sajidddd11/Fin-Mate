import React from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, User, Shield, Bell, Play, ExternalLink } from "lucide-react";
import { BankSmsSettings } from "@/components/settings/BankSmsSettings";
import { YouTubeVideoCard } from "@/components/ui/youtube-video-card";
// import SmsTester from "@/components/settings/SmsTester"; // Removed

const Settings = () => {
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

        {/* Automatic Bank Transaction Setup - YouTube Style */}
        <YouTubeVideoCard
          videoId="-a7osFMLxrM"
          title="Enable Automatic Bank Transactions for iOS Device"
          description="Set up automatic transaction detection from your bank SMS notifications. This feature will automatically categorize and record your transactions without manual entry."
          imageUrl="https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=300&fit=crop&crop=center"
        />

        {false && (
          <GlassCard variant="premium" className="text-center py-12 sm:py-20">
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
