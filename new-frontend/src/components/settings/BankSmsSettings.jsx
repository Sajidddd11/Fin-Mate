import React, { useState, useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { MessageSquare, RefreshCw, AlertCircle, CheckCircle, Info } from "lucide-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { useBankSync } from "@/hooks/useApi";
import { formatDistanceToNow } from "date-fns";
import smsBroadcastService from "@/services/sms-broadcast-service";

export const BankSmsSettings = () => {
  const [isAndroid, setIsAndroid] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const { userBankSenders, refreshUserBankSenders } = useBankSync();
  
  // Check if running on Android
  useEffect(() => {
    setIsAndroid(Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android');
    
    // Check if SMS listener is enabled
    const checkListenerStatus = async () => {
      if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') {
        const enabled = await smsBroadcastService.isEnabled();
        setIsEnabled(enabled);
        
        const lastUpdatedTime = await smsBroadcastService.getLastUpdated();
        if (lastUpdatedTime) {
          setLastUpdated(new Date(lastUpdatedTime));
        }
      }
    };
    
    checkListenerStatus();
  }, []);
  
  // Handle toggle SMS listener
  const handleToggleListener = async () => {
    setIsLoading(true);
    
    try {
      if (isEnabled) {
        // Stop listening
        await smsBroadcastService.stopListening();
        setIsEnabled(false);
      } else {
        // Start listening
        const started = await smsBroadcastService.startListening();
        setIsEnabled(started);
        
        // Update last updated time
        const lastUpdatedTime = await smsBroadcastService.getLastUpdated();
        if (lastUpdatedTime) {
          setLastUpdated(new Date(lastUpdatedTime));
        }
      }
    } catch (error) {
      console.error('Error toggling SMS listener:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Handle refresh bank senders
  const handleRefreshSenders = async () => {
    setIsLoading(true);
    
    try {
      // Refresh from API
      await refreshUserBankSenders();
      
      // Refresh in SMS broadcast service
      if (isAndroid) {
        await smsBroadcastService.refreshBankSenders();
        
        // Update last updated time
        const lastUpdatedTime = await smsBroadcastService.getLastUpdated();
        if (lastUpdatedTime) {
          setLastUpdated(new Date(lastUpdatedTime));
        }
      }
    } catch (error) {
      console.error('Error refreshing bank senders:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  if (!isAndroid) {
    return (
      <div className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-gray-900 text-amber-800 dark:text-amber-200 p-4 flex items-start space-x-3 shadow-sm">
        <span className="mt-1">
          <AlertCircle className="h-5 w-5 text-amber-500 dark:text-amber-300" />
        </span>
        <div>
          <div className="font-semibold text-sm mb-1">Not Available</div>
          <div className="text-sm text-amber-800 dark:text-amber-200">
            Automatic SMS processing is only available on Android devices.
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <MessageSquare className="h-5 w-5" />
          <span>Automatic Bank SMS Processing</span>
        </CardTitle>
        <CardDescription>
          Automatically process bank transaction SMS messages without manual input.
        </CardDescription>
      </CardHeader>
      
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">Enable SMS Listener</h4>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Process bank SMS messages automatically
            </p>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={handleToggleListener}
            disabled={isLoading}
          />
        </div>
        
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">Monitored Bank Numbers</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {userBankSenders?.length || 0} bank numbers configured
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshSenders}
              disabled={isLoading}
              className="border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              {isLoading ? (
                <RefreshCw className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-1" />
              )}
              Refresh
            </Button>
          </div>
          
          {userBankSenders && userBankSenders.length > 0 ? (
            <div className="mt-3 space-y-2">
              {[...new Set(userBankSenders.map(sender => sender.bank_name))].map((bankName) => (
                <div key={bankName} className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500 dark:text-green-400" />
                  <span className="text-sm text-gray-900 dark:text-gray-100">{bankName}</span>
                  <Badge variant="outline" className="text-xs border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300">
                    {userBankSenders.filter(sender => sender.bank_name === bankName).length} numbers
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-3 text-center py-2">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No bank numbers configured. Add a bank account first.
              </p>
            </div>
          )}
        </div>
        
        {lastUpdated && (
          <div className="flex items-center text-xs text-gray-500 dark:text-gray-400">
            <Info className="h-3 w-3 mr-1" />
            Last updated {formatDistanceToNow(lastUpdated, { addSuffix: true })}
          </div>
        )}
      </CardContent>
      
      <CardFooter className="bg-gray-50 dark:bg-gray-800/50 text-xs text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-700 p-3">
        <div className="space-y-2">
          <p>
            <AlertCircle className="h-3 w-3 inline mr-1" />
            This feature requires SMS permission on your device.
          </p>
          <p>
            <Info className="h-3 w-3 inline mr-1" />
            Only SMS from your configured bank numbers will be processed.
          </p>
        </div>
      </CardFooter>
    </Card>
  );
}; 