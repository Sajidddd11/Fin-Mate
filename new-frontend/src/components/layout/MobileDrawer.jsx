import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  CreditCard,
  Target,
  BarChart3,
  Settings,
  Wallet,
  TrendingUp,
  Plus,
  Code,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { AddTransactionModal } from "@/components/modals/AddTransactionModal";
import { useAccounts, useTransactions } from "@/hooks/useApi";
import FormatTaka from "@/components/ui/FormatTaka";
import { CustomThemeSwitch } from "@/components/ui/ThemeSwitch";



// Navigation items that are NOT in the bottom navigation
const navigation = [
  { name: "Transactions", href: "/transactions", icon: CreditCard },
  { name: "Budgets", href: "/budgets", icon: Wallet },
  { name: "Goals", href: "/goals", icon: Target },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

const developerTools = [
  { name: "API Explorer", href: "/api-explorer", icon: Code },
];

export const MobileDrawer = ({ isOpen, onClose }) => {
  console.log("MobileDrawer component file loaded!");
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] =
    useState(false);
  const { accounts, isLoading: accountsLoading } = useAccounts();
  const { transactions, isLoading: transactionsLoading } = useTransactions({
    limit: 3,
  });
  const [totalBalance, setTotalBalance] = useState(0);
  const [monthlyChange, setMonthlyChange] = useState(0);

  // Prevent background scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add("overflow-hidden");
    } else {
      document.body.classList.remove("overflow-hidden");
    }
    return () => {
      document.body.classList.remove("overflow-hidden");
    };
  }, [isOpen]);

  // Calculate total balance and monthly change
  useEffect(() => {
    if (accounts && accounts.length > 0) {
      const total = accounts.reduce(
        (sum, account) => sum + (account.balance || 0),
        0,
      );
      setTotalBalance(total);

      // Calculate monthly change (this is simplified - in a real app you'd calculate based on transactions)
      const currentDate = new Date();
      const firstDayOfMonth = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        1,
      );

      if (transactions && transactions.length > 0) {
        const monthlyTransactions = transactions.filter(
          (t) =>
            new Date(t.date) >= firstDayOfMonth &&
            new Date(t.date) <= currentDate,
        );

        const change = monthlyTransactions.reduce((sum, t) => {
          if (t.type === "income") return sum + (t.amount || 0);
          if (t.type === "expense") return sum - (t.amount || 0);
          return sum;
        }, 0);

        setMonthlyChange(change);
      }
    }
  }, [accounts, transactions]);

  // Close drawer when clicking on a navigation link
  const handleNavClick = () => {
    onClose();
  };

  // Handle backdrop click
  const handleBackdropClick = () => {
    console.log("Backdrop clicked!");
    onClose();
  };

  console.log("MobileDrawer loaded!");

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden bg-black/40"
          onClick={handleBackdropClick}
          style={{ cursor: "pointer" }}
          title="Click to close drawer"
        />
      )}

      {/* Drawer */}
      <div
        className={cn(
          "fixed left-0 top-16 h-[calc(100vh-4rem)] w-72 bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border-r border-gray-200 dark:border-gray-800 overflow-y-auto z-40 transform transition-transform duration-300 ease-in-out lg:hidden pointer-events-auto",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="p-6 backdrop-blur">
          {/* Header with close button */}
          {/* <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">More Options</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Additional features & settings</p>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          </div> */}

                    {/* Theme Toggle */}
          <div className="mb-6">
            <CustomThemeSwitch />
          </div>

          {/* Quick access note */}
          {/* <div className="mb-6 p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="flex items-start space-x-2">
              <div className="text-blue-500 dark:text-blue-400 mt-0.5">💡</div>
              <div>
                <p className="text-xs text-blue-700 dark:text-blue-300 font-medium mb-1">
                  Quick Access Available:
                </p>
                <div className="flex flex-wrap gap-1">
                  {["Dashboard", "Accounts", "Houses", "FinmateAI"].map(
                    (item) => (
                      <span
                        key={item}
                        className="text-xs bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-300 px-2 py-1 rounded-full"
                      >
                        {item}
                      </span>
                    ),
                  )}
                </div>
              </div>
            </div>
          </div> */}

          {/* Quick Add Button */}
          <Button
            className="w-full mb-6 bg-gradient-to-r from-finmate-primary to-finmate-secondary hover:from-finmate-primary/90 hover:to-finmate-secondary/90 text-white shadow-lg"
            onClick={() => setIsAddTransactionModalOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>

          {/* Navigation */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3 px-1">
              Additional Features
            </h3>
            <nav className="space-y-2">
              {navigation.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                      isActive
                        ? "bg-finmate-primary text-white shadow-md"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100",
                    )
                  }
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.name}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Developer Tools */}
          {/* <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Developer</h3>
              <Badge variant="secondary" className="text-xs">
                Beta
              </Badge>
            </div>
            <nav className="space-y-2">
              {developerTools.map((item) => (
                <NavLink
                  key={item.name}
                  to={item.href}
                  onClick={handleNavClick}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200",
                      isActive
                        ? "bg-finmate-info text-white shadow-md"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100",
                    )
                  }
                >
                  <item.icon className="h-5 w-5 mr-3" />
                  {item.name}
                </NavLink>
              ))}
            </nav>
          </div> */}

          {/* Account Summary Card */}
          <GlassCard className="mb-6" variant="subtle" size="sm">
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <TrendingUp className="h-5 w-5 text-finmate-secondary mr-2" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Total Balance
                </span>
              </div>
              {accountsLoading ? (
                <div className="h-8 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-md"></div>
              ) : (
                <>
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    <FormatTaka amount={totalBalance} />
                  </div>
                  <div
                    className={cn(
                      "text-sm mt-1",
                      monthlyChange >= 0
                        ? "text-finmate-secondary"
                        : "text-red-500",
                    )}
                  >
                    {monthlyChange >= 0 ? "+" : ""}
                    <FormatTaka amount={monthlyChange} /> this month
                  </div>
                </>
              )}
            </div>
          </GlassCard>

          {/* Recent Activity */}
          <div>
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3">
              Recent Activity
            </h3>
            {transactionsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-8 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-md"
                  ></div>
                ))}
              </div>
            ) : transactions && transactions.length > 0 ? (
              <div className="space-y-2">
                {transactions.slice(0, 3).map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-2 rounded-md hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-[120px]">
                      {transaction.description ||
                        transaction.category ||
                        transaction.type}
                    </span>
                    <span
                      className={cn(
                        "text-sm font-medium",
                        transaction.type === "income"
                          ? "text-finmate-secondary"
                          : "text-gray-600 dark:text-gray-400",
                      )}
                    >
                      {transaction.type === "expense" ? "-" : "+"}
                      <FormatTaka amount={Math.abs(transaction.amount)} />
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-gray-500 dark:text-gray-400 text-center py-2">
                No recent transactions
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Transaction Modal */}
      <AddTransactionModal
        isOpen={isAddTransactionModalOpen}
        onClose={() => setIsAddTransactionModalOpen(false)}
      />
    </>
  );
};
