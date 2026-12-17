import React, { useState } from "react";
import {
  Crown,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Bot,
  Bluetooth,
  AlertTriangle,
  Clock,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSubscription } from "@/hooks/useApi";
import { useToast } from "@/hooks/use-toast";
import { SubscriptionModal } from "./SubscriptionModal";

export const SubscriptionCard = () => {
  const { toast } = useToast();
  const {
    subscription,
    status,
    isSubscribed,
    isPending,
    isLoading,
    syncStatus,
    unsubscribe,
    isSyncing,
    isUnsubscribing,
  } = useSubscription();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUnsubDialogOpen, setIsUnsubDialogOpen] = useState(false);

  const handleManualSync = async () => {
    try {
      const res = await syncStatus();
      const synced = res?.subscription;
      if (synced?.isSubscribed) {
        toast({
          title: "Subscription Active",
          description: "Your Fin-Mate Pro subscription is active.",
        });
      } else if (synced?.isPending) {
        toast({
          title: "Activation Pending",
          description: "Banglalink is still confirming your charge. Try again in a few seconds.",
        });
      } else {
        toast({
          title: "Status Up to Date",
          description: "You are currently on the Free Plan (not subscribed).",
        });
      }
    } catch {
      // Error toast is handled by the mutation
    }
  };

  const renderStatusBadge = () => {
    if (isSubscribed) {
      return (
        <Badge className="bg-green-500/15 text-green-700 dark:text-green-300 border-green-500/30">
          <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
          Active ({status})
        </Badge>
      );
    }
    if (isPending) {
      return (
        <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30">
          <Clock className="h-3.5 w-3.5 mr-1" />
          Activating ({status})
        </Badge>
      );
    }
    if (status === "TEMPORARY_BLOCKED") {
      return (
        <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
          <AlertTriangle className="h-3.5 w-3.5 mr-1" />
          Paused (Low Balance)
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-gray-600 dark:text-gray-300">
        Free Plan
      </Badge>
    );
  };

  return (
    <>
      <Card className="border-amber-200/70 dark:border-amber-800/40">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-500" />
              <CardTitle className="text-lg">Fin-Mate Pro Subscription</CardTitle>
            </div>
            {!isLoading && renderStatusBadge()}
          </div>
          <CardDescription>
            Banglalink daily plan — ৳1.39/day (BDT 1.00 + VAT/Tax, auto-renews daily). Unlocks AI Chatbot, Bank Sync, and Physical Bluetooth Wallet.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-500 py-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading subscription details...
            </div>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="text-xs">
                  <Bot className="h-3 w-3 mr-1" />
                  FinmateAI Chatbot
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Bank Synchronization
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  <Bluetooth className="h-3 w-3 mr-1" />
                  Physical Bluetooth Wallet
                </Badge>
              </div>

              {subscription?.subscriberIdMasked && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs rounded-lg bg-gray-50 dark:bg-gray-800/60 p-3 border border-gray-100 dark:border-gray-800">
                  <div className="min-w-0">
                    <span className="text-gray-500 dark:text-gray-400 block">Banglalink Subscriber</span>
                    <span
                      className="font-mono font-medium text-gray-900 dark:text-gray-100 block truncate"
                      title={subscription.subscriberIdMasked}
                    >
                      {subscription.subscriberIdMasked}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-gray-500 dark:text-gray-400 block">Last Charged</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100 block truncate">
                      {subscription.lastChargedAt
                        ? new Date(subscription.lastChargedAt).toLocaleString()
                        : "—"}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-gray-500 dark:text-gray-400 block">Plan Rate</span>
                    <span className="font-medium text-gray-900 dark:text-gray-100 block truncate">
                      ৳1.39 / day (incl. tax)
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!isSubscribed && (
                  <Button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
                  >
                    <Crown className="h-4 w-4 mr-2" />
                    Subscribe — ৳1.39/day
                  </Button>
                )}

                {subscription?.subscriberIdMasked && (
                  <Button variant="outline" size="sm" onClick={handleManualSync} disabled={isSyncing}>
                    {isSyncing ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4 mr-2" />
                    )}
                    Refresh Status
                  </Button>
                )}

                {(isSubscribed || isPending || status === "TEMPORARY_BLOCKED") && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-red-600 border-red-200 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-950/30"
                    onClick={() => setIsUnsubDialogOpen(true)}
                    disabled={isUnsubscribing}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Unsubscribe
                  </Button>
                )}
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                {subscription?.plan?.cancelSmsText && subscription?.plan?.cancelSmsShortcode ? (
                  <>
                    You can also cancel anytime via Banglalink SMS by texting{" "}
                    <span className="font-mono font-medium">
                      {subscription.plan.cancelSmsText}
                    </span>{" "}
                    to{" "}
                    <span className="font-mono font-medium">
                      {subscription.plan.cancelSmsShortcode}
                    </span>
                    .
                  </>
                ) : (
                  "You can cancel anytime from Fin-Mate Settings or via Banglalink SMS."
                )}
              </p>
            </>
          )}
        </CardContent>
      </Card>

      <SubscriptionModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />

      <AlertDialog open={isUnsubDialogOpen} onOpenChange={setIsUnsubDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Fin-Mate Pro Subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              Your daily ৳1.39 Banglalink renewal will stop immediately, and access to FinmateAI Chatbot, Automatic Bank Sync, and Physical Bluetooth Wallet will be locked until you re-subscribe.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isUnsubscribing}>Keep Pro</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={isUnsubscribing}
              onClick={async (e) => {
                e.preventDefault();
                try {
                  await unsubscribe();
                  setIsUnsubDialogOpen(false);
                } catch {
                  // Toast handled by mutation
                }
              }}
            >
              {isUnsubscribing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Cancelling...
                </>
              ) : (
                "Yes, Unsubscribe"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
