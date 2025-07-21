import React, { useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Download, FileText, FileSpreadsheet } from "lucide-react";
import { useTransactions } from "@/hooks/useApi";
import { useAuthContext } from "@/contexts/AuthContext";
import exportService from "@/services/exportService";
import AndroidToast from "@/components/ui/android-toast";

const reportTypes = [
  { value: "transactions", label: "Transaction History" },
];

const formats = [
  { value: "pdf", label: "PDF Report" },
  { value: "csv", label: "CSV Data" },
];

const dateRanges = [
  { value: "last7days", label: "Last 7 days" },
  { value: "last30days", label: "Last 30 days" },
  { value: "last90days", label: "Last 90 days" },
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "thisYear", label: "This year" },
  { value: "custom", label: "Custom range" },
];

export const ExportReportModal = ({ isOpen, onClose }) => {
  const { toast } = useToast();
  const { transactions } = useTransactions();
  const { user } = useAuthContext();
  const [androidToast, setAndroidToast] = useState({ show: false, message: '', type: 'success' });
  const [formData, setFormData] = useState({
    reportType: "transactions",
    format: "csv",
    dateRange: "last30days",
    customStartDate: "",
    customEndDate: "",
  });
  const [isExporting, setIsExporting] = useState(false);

  const filterTransactionsByDate = (txs) => {
    if (!txs || txs.length === 0) return [];
    let start, end;
    const now = new Date();
    if (formData.dateRange === "last7days") {
      end = now;
      start = new Date(now); start.setDate(now.getDate() - 6);
    } else if (formData.dateRange === "last30days") {
      end = now;
      start = new Date(now); start.setDate(now.getDate() - 29);
    } else if (formData.dateRange === "last90days") {
      end = now;
      start = new Date(now); start.setDate(now.getDate() - 89);
    } else if (formData.dateRange === "thisMonth") {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    } else if (formData.dateRange === "lastMonth") {
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
    } else if (formData.dateRange === "thisYear") {
      start = new Date(now.getFullYear(), 0, 1);
      end = new Date(now.getFullYear(), 11, 31);
    } else if (formData.dateRange === "custom") {
      if (!formData.customStartDate || !formData.customEndDate) return [];
      start = new Date(formData.customStartDate);
      end = new Date(formData.customEndDate);
    } else {
      return txs;
    }
    console.log("Start:", start, "End:", end);
    return txs.filter(tx => {
      function normalizeToDateOnly(date) {
        const d = new Date(date);
        d.setHours(0, 0, 0, 0);
        return d;
      }
      const txDate = normalizeToDateOnly(tx.date);
      const startDate = normalizeToDateOnly(start);
      const endDate = normalizeToDateOnly(end);
      return txDate >= startDate && txDate <= endDate;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.reportType) {
      toast({
        title: "Error",
        description: "Please select a report type",
        variant: "destructive",
      });
      return;
    }
    if (
      formData.dateRange === "custom" &&
      (!formData.customStartDate || !formData.customEndDate)
    ) {
      toast({
        title: "Error",
        description: "Please select custom date range",
        variant: "destructive",
      });
      return;
    }

    setIsExporting(true);
    
    try {
      const filtered = filterTransactionsByDate(transactions);
      if (!filtered.length) {
        toast({
          title: "No Data",
          description: "No transactions found for the selected range.",
          variant: "destructive",
        });
        setIsExporting(false);
        return;
      }

      console.log('ExportReportModal: Starting export with', filtered.length, 'transactions');
      
      // Use the new export service
      const filename = formData.format === 'csv' ? 'transactions.csv' : 'statement.pdf';
      const result = await exportService.exportData(filtered, formData.format, filename, user);

      console.log('ExportReportModal: Export completed, result:', result);
      
      if (result.success) {
        if (exportService.isAndroid) {
          // Show Android-specific toast at bottom
          const message = formData.format === "csv" 
            ? `CSV file saved to ${result.directory} folder`
            : `PDF file saved to ${result.directory} folder`;
          
          setAndroidToast({
            show: true,
            message,
            type: 'download'
          });
        } else {
          // Show regular toast for web
          if (formData.format === "csv") {
            toast({
              title: "Export Complete! 📊",
              description: "Your transactions have been exported as CSV.",
            });
          } else if (formData.format === "pdf") {
            toast({
              title: "Export Complete! 📄",
              description: "Your transactions have been exported as a PDF statement.",
            });
          }
        }
        setIsExporting(false);
        onClose();
      } else {
        throw new Error('Export failed');
      }
    } catch (error) {
      console.error('ExportReportModal: Export failed:', error);
      const errorMessage = exportService.isAndroid 
        ? "Failed to save file. Please check storage permissions."
        : "Failed to export file. Please try again.";
      
      if (exportService.isAndroid) {
        setAndroidToast({
          show: true,
          message: errorMessage,
          type: 'error'
        });
      } else {
        toast({
          title: "Export Failed",
          description: errorMessage,
          variant: "destructive",
        });
      }
      setIsExporting(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Download className="h-5 w-5 mr-2" />
              Export Financial Report
            </DialogTitle>
          </DialogHeader>
          <DialogDescription>
            Download your transactions as a CSV or PDF file for the selected date range. Only Transaction History is supported for now.
          </DialogDescription>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reportType">Report Type *</Label>
              <Select
                value={formData.reportType}
                onValueChange={(value) => handleChange("reportType", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select report type" />
                </SelectTrigger>
                <SelectContent>
                  {reportTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="format">Format</Label>
                <Select
                  value={formData.format}
                  onValueChange={(value) => handleChange("format", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {formats.map((format) => (
                      <SelectItem key={format.value} value={format.value}>
                        {format.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="dateRange">Date Range</Label>
                <Select
                  value={formData.dateRange}
                  onValueChange={(value) => handleChange("dateRange", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {dateRanges.map((range) => (
                      <SelectItem key={range.value} value={range.value}>
                        {range.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {formData.dateRange === "custom" && (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="customStartDate">Start Date</Label>
                  <Input
                    id="customStartDate"
                    type="date"
                    value={formData.customStartDate}
                    onChange={(e) => handleChange("customStartDate", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customEndDate">End Date</Label>
                  <Input
                    id="customEndDate"
                    type="date"
                    value={formData.customEndDate}
                    onChange={(e) => handleChange("customEndDate", e.target.value)}
                    min={formData.customStartDate}
                  />
                </div>
              </div>
            )}
            <DialogFooter className="flex flex-col sm:flex-row gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isExporting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
                disabled={isExporting}
              >
                {isExporting ? (
                  <>
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></div>
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AndroidToast
        isVisible={androidToast.show}
        message={androidToast.message}
        type={androidToast.type}
        onClose={() => setAndroidToast({ show: false, message: '', type: 'success' })}
      />
    </>
  );
};
