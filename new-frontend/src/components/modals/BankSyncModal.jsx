import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RefreshCw, MessageSquare, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useBankSync } from "@/hooks/useApi";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

// Import bank options from Accounts page - fix the import path
import { bankOptions } from "../../pages/Accounts";

export const BankSyncModal = ({ isOpen, onClose, account }) => {
  const { toast } = useToast();
  const [sms, setSms] = useState("");
  const { processSmsWithApiKey, processSmsWithJwt, isProcessing, formats, isLoading } = useBankSync(account?.id);
  const [supportedBanks, setSupportedBanks] = useState([]);
  
  useEffect(() => {
    if (formats && formats.length > 0) {
      // Extract unique bank names from formats
      const banks = [...new Set(formats.map(format => format.bank_name))];
      setSupportedBanks(banks);
    }
  }, [formats]);

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!sms.trim()) {
      toast({
        title: "Error",
        description: "Please enter the SMS content",
        variant: "destructive",
      });
      return;
    }

    if (account?.apiKey) {
      processSmsWithApiKey({ apiKey: account.apiKey, sms });
    } else if (account?.id) {
      processSmsWithJwt({ accountId: account.id, sms });
    } else {
      toast({
        title: "Error",
        description: "Account information is missing",
        variant: "destructive",
      });
      return;
    }

    // Reset form and close modal on success
    setSms("");
    onClose();
  };

  const bankName = account?.bankName ? 
    bankOptions.find(bank => bank.value === account.bankName)?.label || account.bankName : 
    "Unknown Bank";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <MessageSquare className="h-5 w-5 mr-2" />
            Process Bank SMS
          </DialogTitle>
          <DialogDescription>
            Process SMS notifications from your bank to automatically record transactions.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="account">Account</Label>
            <Input
              id="account"
              value={account?.name || ""}
              readOnly
              disabled
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="bank">Bank</Label>
            <div className="flex items-center space-x-2">
              <Input
                id="bank"
                value={bankName}
                readOnly
                disabled
              />
              {supportedBanks.includes(account?.bankName) ? (
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-300">
                  Supported
                </Badge>
              ) : (
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300">
                  Limited Support
                </Badge>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sms">SMS Content *</Label>
            <Textarea
              id="sms"
              placeholder="Paste the SMS content from your bank here..."
              value={sms}
              onChange={(e) => setSms(e.target.value)}
              rows={5}
              required
            />
            <p className="text-xs text-gray-500">
              Example: "Your account ending in 1234 has been debited $45.67 for a purchase at MERCHANT NAME on 01/15/2023."
            </p>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-4 w-4 text-amber-500" />
              <h4 className="text-sm font-medium">Supported SMS Formats</h4>
            </div>
            <p className="text-xs text-gray-500">
              We support transaction SMS notifications from most major banks. For best results, copy and paste the entire SMS without modifications.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSms("");
                onClose();
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isProcessing}
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Process SMS
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}; 