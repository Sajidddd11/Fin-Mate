import React, { useState, useEffect } from "react";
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

// Budget categories aligned with transaction categories
const budgetCategories = [
  { value: "all", label: "All Categories" },
  { value: "food", label: "Food & Dining" },
  { value: "shopping", label: "Shopping" },
  { value: "housing", label: "Housing" },
  { value: "transportation", label: "Transportation" },
  { value: "utilities", label: "Bills & Utilities" },
  { value: "entertainment", label: "Entertainment" },
  { value: "healthcare", label: "Healthcare" },
  { value: "education", label: "Education" },
  { value: "personal", label: "Personal Care" },
  { value: "gift", label: "Gifts & Donations" },
  { value: "other_expense", label: "Other" },
];

const budgetPeriods = [
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "yearly", label: "Yearly" },
];

export const CreateBudgetModal = ({ isOpen, onClose, onSubmit, budget }) => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    amount: "",
    period: "monthly",
    alertThreshold: "80",
    description: "",
  });

  // When a budget is provided for editing, update the form
  useEffect(() => {
    if (budget) {
      setFormData({
        name: budget.name || "",
        category: budget.category || "",
        amount: budget.amount ? budget.amount.toString() : "",
        period: budget.period || "monthly",
        alertThreshold: budget.alert_threshold ? budget.alert_threshold.toString() : "80",
        description: budget.description || "",
      });
    } else {
      // Reset form when creating a new budget
      setFormData({
        name: "",
        category: "",
        amount: "",
        period: "monthly",
        alertThreshold: "80",
        description: "",
      });
    }
  }, [budget, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.category || !formData.amount) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    // Convert string values to appropriate types
    const budgetData = {
      name: formData.name,
      category: formData.category,
      amount: parseFloat(formData.amount),
      period: formData.period,
      alertThreshold: parseInt(formData.alertThreshold, 10),
      description: formData.description,
    };

    onSubmit(budgetData);
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getAlertAmount = () => {
    const amount = parseFloat(formData.amount);
    const threshold = parseFloat(formData.alertThreshold);
    if (amount && threshold) {
      return ((amount * threshold) / 100).toFixed(2);
    }
    return "0.00";
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{budget ? "Edit Budget" : "Create New Budget"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Budget Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              placeholder="e.g., Monthly Groceries"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => handleChange("category", value)}
                required
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {budgetCategories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {formData.category === "all" && (
                <p className="text-xs text-gray-500 mt-1">
                  This budget will track spending across all expense categories.
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="period">Period</Label>
              <Select
                value={formData.period}
                onValueChange={(value) => handleChange("period", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {budgetPeriods.map((period) => (
                    <SelectItem key={period.value} value={period.value}>
                      {period.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Budget Amount *</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={formData.amount}
                onChange={(e) => handleChange("amount", e.target.value)}
                placeholder="500.00"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="alertThreshold">Alert at % spent</Label>
              <Input
                id="alertThreshold"
                type="number"
                min="1"
                max="100"
                value={formData.alertThreshold}
                onChange={(e) => handleChange("alertThreshold", e.target.value)}
                placeholder="80"
              />
            </div>
          </div>

          {formData.amount && formData.alertThreshold && (
            <div className="bg-yellow-50 p-3 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Alert:</strong> You'll receive a notification when
                you've spent{" "}
                <span className="font-semibold">${getAlertAmount()}</span> (
                {formData.alertThreshold}% of your budget).
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="Add notes about this budget..."
              rows={3}
            />
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            >
              {budget ? "Update Budget" : "Create Budget"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
