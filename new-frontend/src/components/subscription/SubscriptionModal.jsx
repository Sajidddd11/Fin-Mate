import React, { useState, useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Crown,
  Bot,
  RefreshCw,
  Bluetooth,
  CheckCircle2,
  Loader2,
  Phone,
  ShieldCheck,
  Clock,
  AlertCircle,
} from "lucide-react";
import { useSubscription } from "@/hooks/useApi";
import { useAuthContext } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const PRO_FEATURES = [
  { icon: Bot, label: "FinmateAI Chatbot", desc: "AI assistant for tracking & insights" },
  { icon: RefreshCw, label: "Bank Synchronization", desc: "Automatic bank SMS transaction sync" },
  { icon: Bluetooth, label: "Physical Bluetooth Wallet", desc: "ESP32 hardware wallet sync" },
];

export const SubscriptionModal = ({ isOpen, onClose, triggerFeature }) => {
  const { user } = useAuthContext();
  const { toast } = useToast();
  const {
    subscription,
    requestOtp,
    verifyOtp,
    syncStatus,
    isRequestingOtp,
    isVerifyingOtp,
    isSyncing,
  } = useSubscription();

  const [step, setStep] = useState("offer"); // 'offer' | 'otp' | 'activating' | 'active'
  const [phoneNumber, setPhoneNumber] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [otpSessionId, setOtpSessionId] = useState(null);
  const [maskedPhone, setMaskedPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const pollCountRef = useRef(0);

  // Reset modal state on open
  useEffect(() => {
    if (isOpen) {
      setStep("offer");
      setConsentAccepted(false);
      setOtpSessionId(null);
      setMaskedPhone("");
      setOtp("");
      setSecondsLeft(0);
      setErrorMsg("");
      pollCountRef.current = 0;

      // Prefill user's saved phone if available
      if (user?.phoneNumber) {
        setPhoneNumber(user.phoneNumber.replace(/^\+?88/, ""));
      }
    }
  }, [isOpen, user?.phoneNumber]);

  // 5-minute OTP countdown timer
  useEffect(() => {
    if (step !== "otp" || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [step, secondsLeft]);

  // Poll /subscription/sync after OTP verify while Applink finishes the async charge (~15-40s)
  useEffect(() => {
    if (step !== "activating" || !isOpen) return;

    let cancelled = false;
    const poll = async () => {
      if (cancelled || pollCountRef.current >= 15) return;
      pollCountRef.current += 1;
      try {
        const res = await syncStatus();
        if (!cancelled && res?.subscription?.isSubscribed) {
          setStep("active");
          toast({
            title: "Fin-Mate Pro Activated!",
            description: "AI Chatbot, Bank Sync, and Bluetooth Wallet are now unlocked.",
          });
        }
      } catch {
        // Keep waiting; user can also tap Check Status Now
      }
    };

    const interval = setInterval(poll, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [step, isOpen, syncStatus, toast]);

  const formatCountdown = (totalSeconds) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!phoneNumber.trim()) {
      setErrorMsg("Please enter your Banglalink phone number (e.g., 019XXXXXXXX or 014XXXXXXXX).");
      return;
    }
    if (!consentAccepted) {
      setErrorMsg("Please check the consent box to confirm the daily ৳1.39 charge before continuing.");
      return;
    }

    const isAndroid =
      Capacitor.isNativePlatform &&
      Capacitor.isNativePlatform() &&
      Capacitor.getPlatform() === "android";

    try {
      const res = await requestOtp({
        phoneNumber: phoneNumber.trim(),
        consentAccepted: true,
        channel: isAndroid ? "android_otp" : "web_otp",
        clientMeta: {
          client: isAndroid ? "MOBILEAPP" : "WEBAPP",
          device: isAndroid ? "Android" : "Browser",
          os: isAndroid ? "android" : "web",
        },
      });

      setOtpSessionId(res.otpSessionId);
      setMaskedPhone(res.maskedPhone || phoneNumber.trim());
      setSecondsLeft(res.expiresInSeconds || 300);
      setOtp("");
      setStep("otp");
      toast({
        title: "Banglalink PIN Sent",
        description: "Check your SMS and enter the PIN within 5 minutes.",
      });
    } catch (err) {
      setErrorMsg(err.message || "Failed to send PIN. Please try again.");
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (!otp.trim()) {
      setErrorMsg("Please enter the PIN code from your Banglalink SMS.");
      return;
    }
    if (secondsLeft === 0) {
      setErrorMsg("This PIN has expired. Please go back and request a new PIN.");
      return;
    }

    try {
      const res = await verifyOtp({
        otpSessionId,
        otp: otp.trim(),
      });

      if (res?.subscription?.isSubscribed) {
        setStep("active");
        toast({
          title: "Fin-Mate Pro Activated!",
          description: "All Pro features are now unlocked.",
        });
      } else {
        pollCountRef.current = 0;
        setStep("activating");
      }
    } catch (err) {
      setErrorMsg(err.message || "Verification failed. Please check the PIN and try again.");
    }
  };

  const handleManualSync = async () => {
    setErrorMsg("");
    try {
      const res = await syncStatus();
      if (res?.subscription?.isSubscribed) {
        setStep("active");
        toast({
          title: "Fin-Mate Pro Activated!",
          description: "All Pro features are now unlocked.",
        });
      } else {
        toast({
          title: "Still activating",
          description: `Current status: ${res?.subscription?.status || "PENDING"}. Please wait a few seconds or check your Banglalink balance.`,
        });
      }
    } catch (err) {
      setErrorMsg(err.message || "Could not refresh status right now.");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px] bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Crown className="h-5 w-5 text-amber-500" />
              <span>Fin-Mate Pro</span>
            </DialogTitle>
            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30">
              ৳1.39 / day
            </Badge>
          </div>
          <DialogDescription>
            {triggerFeature
              ? `Subscribe to Fin-Mate Pro via Banglalink to unlock ${triggerFeature} and all Pro features.`
              : "Unlock AI Chatbot, Automatic Bank Sync, and Physical Bluetooth Wallet with Banglalink."}
          </DialogDescription>
        </DialogHeader>

        {step === "offer" && (
          <form onSubmit={handleRequestOtp} className="space-y-4 py-2">
            {/* Features list */}
            <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/50 p-3 space-y-2.5">
              {PRO_FEATURES.map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="mt-0.5 h-7 w-7 rounded-md bg-finmate-primary/10 text-finmate-primary flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium leading-tight">{label}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Pricing & cancellation disclosure */}
            <div className="rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              <p className="font-semibold">
                Billing: ৳1.39/day (BDT 1.00 + VAT/Tax) — Auto-renews daily via Banglalink
              </p>
              <p>
                {subscription?.plan?.cancelSmsText && subscription?.plan?.cancelSmsShortcode ? (
                  <>
                    Cancel anytime from Fin-Mate Settings or by texting{" "}
                    <span className="font-mono font-semibold">
                      {subscription.plan.cancelSmsText}
                    </span>{" "}
                    to{" "}
                    <span className="font-mono font-semibold">
                      {subscription.plan.cancelSmsShortcode}
                    </span>
                    .
                  </>
                ) : (
                  "Cancel anytime from Fin-Mate Settings or via Banglalink SMS."
                )}
              </p>
            </div>

            {/* Phone input */}
            <div className="space-y-1.5">
              <Label htmlFor="bl-phone" className="flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" />
                Banglalink Mobile Number
              </Label>
              <Input
                id="bl-phone"
                type="tel"
                placeholder="019XXXXXXXX or 014XXXXXXXX"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                disabled={isRequestingOtp}
                required
              />
            </div>

            {/* Explicit unchecked consent checkbox */}
            <div className="flex items-start space-x-2.5 pt-1">
              <Checkbox
                id="applink-consent"
                checked={consentAccepted}
                onCheckedChange={(checked) => setConsentAccepted(Boolean(checked))}
                disabled={isRequestingOtp}
              />
              <Label
                htmlFor="applink-consent"
                className="text-xs leading-relaxed text-gray-600 dark:text-gray-300 font-normal cursor-pointer"
              >
                I agree to subscribe to Fin-Mate Pro at{" "}
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  BDT 1.39/day (tax inclusive, auto-renewing daily)
                </span>{" "}
                charged to my Banglalink balance.
              </Label>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={onClose} disabled={isRequestingOtp}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isRequestingOtp || !consentAccepted}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                {isRequestingOtp ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending PIN...
                  </>
                ) : (
                  "Send Banglalink PIN"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4 py-2">
            <div className="rounded-lg border border-blue-200 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/30 p-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-medium text-blue-900 dark:text-blue-200">
                  PIN sent to {maskedPhone}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-blue-700 dark:text-blue-300">
                  <Clock className="h-3.5 w-3.5" />
                  {formatCountdown(secondsLeft)}
                </span>
              </div>
              <p className="text-xs text-blue-800/80 dark:text-blue-300/80 mt-1">
                Enter the PIN from your Banglalink SMS to confirm your ৳1.39/day subscription.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="applink-otp" className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verification PIN
              </Label>
              <Input
                id="applink-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter PIN (e.g., 47420)"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                disabled={isVerifyingOtp}
                autoFocus
                required
              />
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-md bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <DialogFooter className="flex flex-col sm:flex-row gap-2 sm:justify-between">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStep("offer");
                  setErrorMsg("");
                }}
                disabled={isVerifyingOtp}
              >
                Change number / Resend
              </Button>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={onClose} disabled={isVerifyingOtp}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isVerifyingOtp || !otp.trim() || secondsLeft === 0}
                  className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
                >
                  {isVerifyingOtp ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Verify & Activate"
                  )}
                </Button>
              </div>
            </DialogFooter>
          </form>
        )}

        {step === "activating" && (
          <div className="py-6 text-center space-y-4">
            <Loader2 className="h-10 w-10 animate-spin text-finmate-primary mx-auto" />
            <div>
              <h3 className="font-semibold text-lg">Activating Fin-Mate Pro...</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Your PIN is verified. Waiting for Banglalink to confirm the ৳1.39 daily charge (usually takes a few seconds).
              </p>
            </div>
            {errorMsg && (
              <p className="text-xs text-red-500">{errorMsg}</p>
            )}
            <div className="flex justify-center gap-2 pt-2">
              <Button variant="outline" onClick={handleManualSync} disabled={isSyncing}>
                {isSyncing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Check Status Now
              </Button>
              <Button variant="ghost" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}

        {step === "active" && (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
            <div>
              <h3 className="font-semibold text-lg">Fin-Mate Pro is Active!</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                FinmateAI Chatbot, Automatic Bank Sync, and Physical Bluetooth Wallet are now unlocked.
              </p>
            </div>
            <Button
              onClick={onClose}
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            >
              Start Using Pro Features
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
