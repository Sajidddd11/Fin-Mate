import React from "react";
import { GlassCard } from "@/components/ui/glass-card";
import { formatCurrency } from "@/lib/utils";
import { format, parseISO, isValid } from "date-fns";
import FormatTaka from "@/components/ui/FormatTaka";

const ExpenseItem = ({ expense }) => {
  // Safely format the date with fallback
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    
    try {
      // Try to parse the date string
      const date = parseISO(dateString);
      if (isValid(date)) {
        return format(date, "MMM d, yyyy");
      }
      return "Invalid Date";
    } catch (error) {
      console.warn("Error formatting date:", dateString, error);
      return "N/A";
    }
  };

  return (
    <GlassCard>
      <div className="flex justify-between items-start">
        <div className="flex-1">
          <h3 className="font-semibold">{expense.description || "No description"}</h3>
          <p className="text-sm text-gray-500 mt-1">
            Paid by {expense.paid_by?.name || 'Unknown'} • {formatDate(expense.date)}
          </p>
          {expense.note && (
            <p className="text-sm text-gray-600 mt-2">{expense.note}</p>
          )}
        </div>
        <div className="text-right ml-4">
          <p className="text-lg font-bold"><FormatTaka amount={expense.amount || 0} /></p>
          <p className="text-sm text-gray-500">
            Split between {expense.split_between?.length || 0} members
          </p>
        </div>
      </div>
    </GlassCard>
  );
};

export default ExpenseItem; 