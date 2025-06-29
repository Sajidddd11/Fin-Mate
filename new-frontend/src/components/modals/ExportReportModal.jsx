import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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

const reportTypes = [
  { value: "transactions", label: "Transaction History" },
  { value: "budgets", label: "Budget Summary" },
  { value: "goals", label: "Goals Progress" },
  { value: "accounts", label: "Account Balances" },
  { value: "analytics", label: "Financial Analytics" },
];

const formats = [
  { value: "pdf", label: "PDF Report", icon: FileText },
  { value: "csv", label: "CSV Data", icon: FileSpreadsheet },
  { value: "excel", label: "Excel Spreadsheet", icon: FileSpreadsheet },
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
  const [formData, setFormData] = useState({
    reportType: "",
    format: "pdf",
    dateRange: "last30days",
    customStartDate: "",
    customEndDate: "",
    includeCharts: true,
    includeSummary: true,
    email: "",
  });

  const [isExporting, setIsExporting] = useState(false);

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

    // Simulate export process
    await new Promise((resolve) => setTimeout(resolve, 2000));

    const reportTypeLabel = reportTypes.find(
      (type) => type.value === formData.reportType,
    )?.label;
    const formatLabel = formats.find(
      (format) => format.value === formData.format,
    )?.label;

    toast({
      title: "Export Complete! 📊",
      description: `Your ${reportTypeLabel} report (${formatLabel}) has been generated and ${formData.email ? "sent to your email" : "downloaded"} successfully.`,
    });

    setIsExporting(false);
    onClose();
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Download className="h-5 w-5 mr-2" />
            Export Financial Report
          </DialogTitle>
        </DialogHeader>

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
                      <div className="flex items-center">
                        <format.icon className="h-4 w-4 mr-2" />
                        {format.label}
                      </div>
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
                  onChange={(e) =>
                    handleChange("customStartDate", e.target.value)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="customEndDate">End Date</Label>
                <Input
                  id="customEndDate"
                  type="date"
                  value={formData.customEndDate}
                  onChange={(e) =>
                    handleChange("customEndDate", e.target.value)
                  }
                  min={formData.customStartDate}
                />
              </div>
            </div>
          )}

          <div className="space-y-3">
            <Label>Include in Report</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeCharts"
                  checked={formData.includeCharts}
                  onCheckedChange={(checked) =>
                    handleChange("includeCharts", checked)
                  }
                />
                <Label htmlFor="includeCharts" className="text-sm">
                  Charts and visualizations
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="includeSummary"
                  checked={formData.includeSummary}
                  onCheckedChange={(checked) =>
                    handleChange("includeSummary", checked)
                  }
                />
                <Label htmlFor="includeSummary" className="text-sm">
                  Executive summary
                </Label>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email to (Optional)</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              placeholder="your@email.com"
            />
            <p className="text-xs text-gray-500">
              Leave empty to download directly
            </p>
          </div>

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
                  Export Report
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
