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

const goalCategories = [
  "Emergency Fund",
  "Vacation",
  "New Car",
  "Home Down Payment",
  "Wedding",
  "Education",
  "Retirement",
  "Investment",
  "Other",
];

export const CreateGoalModal = ({
  isOpen,
  onClose,
  onSubmit,
  goal,
  isContribution = false,
  onAddContribution,
}) => {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    targetAmount: "",
    currentAmount: "0",
    targetDate: "",
    category: "",
    description: "",
  });

  const [contributionData, setContributionData] = useState({
    amount: "",
    date: new Date().toISOString().split("T")[0],
    description: "",
  });

  // When a goal is provided for editing, update the form
  useEffect(() => {
    if (goal) {
      setFormData({
        name: goal.name || "",
        targetAmount: goal.target_amount ? goal.target_amount.toString() : "",
        currentAmount: goal.current_amount
          ? goal.current_amount.toString()
          : "0",
        targetDate: goal.target_date ? goal.target_date.split("T")[0] : "",
        category: goal.category || "",
        description: goal.description || "",
      });
    } else {
      // Reset form when creating a new goal
      setFormData({
        name: "",
        targetAmount: "",
        currentAmount: "0",
        targetDate: "",
        category: "",
        description: "",
      });
    }

    // Reset contribution form
    setContributionData({
      amount: "",
      date: new Date().toISOString().split("T")[0],
      description: "",
    });
  }, [goal, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (isContribution) {
      // Handle contribution submission
      if (!contributionData.amount) {
        toast({
          title: "Error",
          description: "Please enter a contribution amount",
          variant: "destructive",
        });
        return;
      }

      onAddContribution({
        amount: parseFloat(contributionData.amount),
        date: contributionData.date,
        description: contributionData.description,
      });
    } else {
      // Handle goal creation/update
      if (
        !formData.name ||
        !formData.targetAmount ||
        !formData.targetDate ||
        !formData.category
      ) {
        toast({
          title: "Error",
          description: "Please fill in all required fields, including category",
          variant: "destructive",
        });
        return;
      }

      // Convert string values to appropriate types
      const goalData = {
        name: formData.name,
        targetAmount: parseFloat(formData.targetAmount),
        currentAmount: parseFloat(formData.currentAmount || 0),
        targetDate: formData.targetDate,
        category: formData.category,
        description: formData.description,
      };

      onSubmit(goalData);
    }
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleContributionChange = (field, value) => {
    setContributionData((prev) => ({ ...prev, [field]: value }));
  };

  const calculateMonthsToGoal = () => {
    if (!formData.targetDate) return 0;
    const target = new Date(formData.targetDate);
    const now = new Date();
    const diffTime = Math.abs(target - now);
    const diffMonths = Math.ceil(diffTime / (1000 * 60 * 60 * 24 * 30));
    return diffMonths;
  };

  const calculateMonthlySavings = () => {
    const months = calculateMonthsToGoal();
    const remaining =
      parseFloat(formData.targetAmount) -
      parseFloat(formData.currentAmount || 0);
    if (months <= 0 || remaining <= 0) return 0;
    return (remaining / months).toFixed(2);
  };

  // Determine which form to show based on isContribution prop
  const renderForm = () => {
    if (isContribution) {
      return (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Contribution Amount *</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              value={contributionData.amount}
              onChange={(e) =>
                handleContributionChange("amount", e.target.value)
              }
              placeholder="100.00"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={contributionData.date}
              onChange={(e) => handleContributionChange("date", e.target.value)}
              max={new Date().toISOString().split("T")[0]}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contributionDescription">
              Description (Optional)
            </Label>
            <Textarea
              id="contributionDescription"
              value={contributionData.description}
              onChange={(e) =>
                handleContributionChange("description", e.target.value)
              }
              placeholder="Add notes about this contribution..."
              rows={2}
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
              Add Contribution
            </Button>
          </DialogFooter>
        </form>
      );
    }

    // Default goal creation/editing form
    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Goal Name *</Label>
          <Input
            id="name"
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="e.g., Emergency Fund"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="targetAmount">Target Amount *</Label>
            <Input
              id="targetAmount"
              type="number"
              step="0.01"
              value={formData.targetAmount}
              onChange={(e) => handleChange("targetAmount", e.target.value)}
              placeholder="10000"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="currentAmount">Current Amount</Label>
            <Input
              id="currentAmount"
              type="number"
              step="0.01"
              value={formData.currentAmount}
              onChange={(e) => handleChange("currentAmount", e.target.value)}
              placeholder="0"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="targetDate">Target Date *</Label>
            <Input
              id="targetDate"
              type="date"
              value={formData.targetDate}
              onChange={(e) => handleChange("targetDate", e.target.value)}
              min={new Date().toISOString().split("T")[0]}
              required
              className="text-gray-900 dark:text-white "
            />
          </div>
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
                {goalCategories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {formData.targetAmount && formData.targetDate && (
          <div className=" border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-gray-900 text-amber-800 dark:text-amber-200 p-3 rounded-lg">
            <p className="text-xs text-blue-800 dark:text-white">
              <strong>💡 Tip:</strong> To reach your goal, you'll need to save
              approximately{" "}
              <span className="font-semibold">
                ${calculateMonthlySavings()}
              </span>{" "}
              per month for the next{" "}
              <span className="font-semibold">{calculateMonthsToGoal()}</span>{" "}
              months.
            </p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="description">Description (Optional)</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="Describe your goal and why it's important to you..."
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
            {goal ? "Update Goal" : "Create Goal"}
          </Button>
        </DialogFooter>
      </form>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isContribution
              ? "Add Contribution"
              : goal
                ? "Edit Goal"
                : "Create New Savings Goal"}
          </DialogTitle>
        </DialogHeader>

        {renderForm()}
      </DialogContent>
    </Dialog>
  );
};
