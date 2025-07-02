import React from "react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import RecentExpenseItem from "./RecentExpenseItem";
import MemberSummaryItem from "./MemberSummaryItem";

const OverviewSection = ({ 
  expenses, 
  memberBalances, 
  getInitials, 
  onViewAllExpenses, 
  onViewAllMembers 
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Expenses */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Recent Expenses</h3>
          <Button variant="ghost" size="sm" onClick={onViewAllExpenses}>
            View All
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        <div className="space-y-3">
          {expenses.slice(0, 5).map((expense) => (
            <RecentExpenseItem key={expense.id} expense={expense} />
          ))}
          {expenses.length === 0 && (
            <p className="text-gray-500 text-center py-4">No expenses yet</p>
          )}
        </div>
      </GlassCard>

      {/* Members Summary */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Members Summary</h3>
          <Button variant="ghost" size="sm" onClick={onViewAllMembers}>
            View All
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
        <div className="space-y-3">
          {memberBalances?.slice(0, 5).map((member) => (
            <MemberSummaryItem 
              key={member.user_id} 
              member={member} 
              getInitials={getInitials} 
            />
          ))}
          {(!memberBalances || memberBalances.length === 0) && (
            <p className="text-gray-500 text-center py-4">No members yet</p>
          )}
        </div>
      </GlassCard>
    </div>
  );
};

export default OverviewSection; 