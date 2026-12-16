import React, { useState, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, User, Shield, Bell, Play, ExternalLink } from "lucide-react";
import { BankSmsSettings } from "@/components/settings/BankSmsSettings";
import { SubscriptionCard } from "@/components/subscription/SubscriptionCard";
import { SubscriptionGate } from "@/components/subscription/SubscriptionGate";
import { YouTubeVideoCard } from "@/components/ui/youtube-video-card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
// import SmsTester from "@/components/settings/SmsTester"; // Removed
import { bluetoothWalletService } from "@/services/bluetooth-wallet-service";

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

        {/* Fin-Mate Pro Subscription Management */}
        <SubscriptionCard />

        {/* Automatic Bank Transaction Setup - YouTube Style */}
        <SubscriptionGate
          featureName="Bank Synchronization"
          description="Subscribe to Fin-Mate Pro (৳1.39/day via Banglalink) to enable automatic bank SMS transaction detection and syncing."
          compact
        >
          <div className="space-y-4">
            <YouTubeVideoCard
              videoId="-a7osFMLxrM"
              title="Enable Automatic Bank Transactions for iOS Device"
              description="Set up automatic transaction detection from your bank SMS notifications. This feature will automatically categorize and record your transactions without manual entry."
              imageUrl="https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=300&fit=crop&crop=center"
            />
            <BankSmsSettings />
          </div>
        </SubscriptionGate>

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

        {/* Wallet Auto-Reconnect Setting */}
        <SubscriptionGate
          featureName="Physical Bluetooth Wallet"
          description="Subscribe to Fin-Mate Pro (৳1.39/day via Banglalink) to connect and auto-reconnect your ESP32 physical wallet."
          compact
        >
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
        </SubscriptionGate>

        {/* SMS Testing Tool - Removed */}
        {/* <GlassCard>
          <SmsTester />
        </GlassCard> */}
      </div>
    </ResponsiveLayout>
  );
};

export default Settings;
