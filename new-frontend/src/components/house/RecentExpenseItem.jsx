import React from "react";
import { formatCurrency } from "@/lib/utils";
import { format, parseISO, isValid } from "date-fns";
import FormatTaka from "@/components/ui/FormatTaka";

const RecentExpenseItem = ({ expense }) => {
  // Safely format the date with fallback
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    
    try {
      // Try to parse the date string
      const date = parseISO(dateString);
      if (isValid(date)) {
        return format(date, "MMM d");
      }
      return "Invalid Date";
    } catch (error) {
      console.warn("Error formatting date:", dateString, error);
      return "N/A";
    }
  };

  return (
    <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
      <div>
        <p className="font-medium">{expense.description || "No description"}</p>
        <p className="text-sm text-gray-500">
          Paid by {expense.paid_by?.name || 'Unknown'}
        </p>
      </div>
      <div className="text-right">
        <p className="font-semibold"><FormatTaka amount={expense.amount || 0} /></p>
        <p className="text-sm text-gray-500">
          {formatDate(expense.date)}
        </p>
      </div>
    </div>
  );
};

export default RecentExpenseItem; 