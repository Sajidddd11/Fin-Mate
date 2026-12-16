import React, { useState } from "react";
import { Crown, Lock, RefreshCw, AlertTriangle, Loader2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { useSubscription } from "@/hooks/useApi";
import { SubscriptionModal } from "./SubscriptionModal";

/**
 * Reusable gate for Pro features (AI Chatbot, Bank Synchronization, Physical Bluetooth Wallet).
 */
export const SubscriptionGate = ({
  children,
  featureName = "this Pro feature",
  description,
  compact = false,
}) => {
  const { isSubscribed, isPending, status, isLoading, syncStatus, isSyncing } = useSubscription();
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className={compact ? "py-6 flex justify-center" : "py-16 flex justify-center"}>
        <Loader2 className="h-6 w-6 animate-spin text-finmate-primary" />
      </div>
    );
  }

  if (isSubscribed) {
    return children;
  }

  const isTemporarilyBlocked = status === "TEMPORARY_BLOCKED";

  return (
    <>
      <GlassCard
        variant="subtle"
        className={
          compact
            ? "border border-amber-200/80 dark:border-amber-800/50 p-4"
            : "max-w-lg mx-auto my-8 border border-amber-200/80 dark:border-amber-800/50 p-6 sm:p-8 text-center"
        }
      >
        <div
          className={
            compact
              ? "flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              : "flex flex-col items-center space-y-4"
          }
        >
          <div className={compact ? "flex items-start gap-3" : "flex flex-col items-center space-y-3"}>
            <div className="h-11 w-11 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              {isTemporarilyBlocked ? (
                <AlertTriangle className="h-5 w-5" />
              ) : isPending ? (
                <Clock className="h-5 w-5" />
              ) : (
                <Lock className="h-5 w-5" />
              )}
            </div>
            <div className={compact ? "text-left" : "text-center"}>
              <div className={compact ? "flex items-center gap-2 flex-wrap" : "flex items-center justify-center gap-2 flex-wrap"}>
                <h3 className="font-semibold text-base sm:text-lg text-gray-900 dark:text-gray-100">
                  {isTemporarilyBlocked
                    ? "Subscription Renewal Paused"
                    : isPending
                      ? "Activation In Progress"
                      : `${featureName} is a Pro Feature`}
                </h3>
                <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
                  <Crown className="h-3 w-3 mr-1" />
                  ৳1.39/day
                </Badge>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {isTemporarilyBlocked
                  ? "Your daily Banglalink renewal failed (likely low balance). Please recharge your Banglalink SIM and tap Refresh Status."
                  : isPending
                    ? "Banglalink is completing your subscription activation. Tap Refresh Status in a few seconds."
                    : description ||
                      `Subscribe to Fin-Mate Pro (৳1.39/day via Banglalink, auto-renewing daily) to unlock FinmateAI Chatbot, Automatic Bank Sync, and Physical Bluetooth Wallet.`}
              </p>
            </div>
          </div>

          <div className={compact ? "flex items-center gap-2 shrink-0" : "flex items-center justify-center gap-3 pt-2"}>
            {(isPending || isTemporarilyBlocked) && (
              <Button
                variant="outline"
                size={compact ? "sm" : "default"}
                onClick={() => syncStatus()}
                disabled={isSyncing}
              >
                {isSyncing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Refresh Status
              </Button>
            )}
            {!isPending && (
              <Button
                size={compact ? "sm" : "default"}
                onClick={() => setIsModalOpen(true)}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Crown className="h-4 w-4 mr-2" />
                {isTemporarilyBlocked ? "Re-subscribe" : "Unlock Pro — ৳1.39/day"}
              </Button>
            )}
          </div>
        </div>
      </GlassCard>

      <SubscriptionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        triggerFeature={featureName}
      />
    </>
  );
};
