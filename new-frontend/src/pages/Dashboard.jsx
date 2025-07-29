import React from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  CreditCard,
  Target,
  BarChart3,
  AlertCircle,
  Building2,
  PiggyBank,
  Eye,
  Plus,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { OverviewCard } from "@/components/dashboard/OverviewCard";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useDashboard, useAccounts } from "@/hooks/useApi";
import { cn } from "@/lib/utils";
import { useAuthContext } from "@/contexts/AuthContext";
import FormatTaka from "@/components/ui/FormatTaka";
import { useState } from "react";
import { OverviewCardTwo } from "../components/dashboard/OverviewCardTwo";
import { useKeenSlider } from "keen-slider/react";
import "keen-slider/keen-slider.min.css";

const months = [
  { label: "This Month", value: "this" },
  { label: "Last Month", value: "last" },
  // Add more months as needed, e.g.:
  // { label: "June 2024", value: "2024-06" },
  // { label: "May 2024", value: "2024-05" },
];

const Dashboard = () => {
  const [selectedMonth, setSelectedMonth] = useState("this");
  const { toast } = useToast();
  const { overview, recentTransactions, accountSummary, isLoading, refetch } =
    useDashboard();
  const { accounts, isLoading: accountsLoading } = useAccounts();
  const { user } = useAuthContext();

  // Debug: Log the recent transactions data
  console.log("Recent transactions:", recentTransactions);
  console.log("First transaction:", recentTransactions?.[0]);
  if (recentTransactions?.[0]) {
    console.log("First transaction accounts:", {
      from_account: recentTransactions[0].from_account,
      to_account: recentTransactions[0].to_account
    });
  }

  const showTestNotification = () => {
    toast({
      title: "Welcome to Fin-Mate! 🎉",
      description: "Your notification system is working perfectly!",
      duration: 4444,
    });
  };

  // Default account icons for different types
  const getAccountIcon = (type) => {
    switch (type) {
      case "checking":
        return Building2;
      case "savings":
        return PiggyBank;
      case "credit":
        return CreditCard;
      case "investment":
        return TrendingUp;
      default:
        return Wallet;
    }
  };

  // Get color class based on account type
  const getAccountColor = (type) => {
    switch (type) {
      case "checking":
        return "bg-blue-500";
      case "savings":
        return "bg-green-500";
      case "credit":
        return "bg-purple-500";
      case "investment":
        return "bg-amber-500";
      default:
        return "bg-gray-500";
    }
  };

  // Get greeting based on time of day
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  // Helper function to get category display name
  const getCategoryDisplayName = (category) => {
    if (!category) return "Uncategorized";
    if (typeof category === "string") return category;
    if (typeof category === "object") {
      console.log("Category object:", category);
      // Handle different possible object structures
      if (category.primary) return category.primary;
      if (category.name) return category.name;
      if (category.label) return category.label;
      if (category.value) return category.value;
      // If none of the above, return a string representation
      return JSON.stringify(category);
    }
    return "Uncategorized";
  };

  const [showAll, setShowAll] = useState(false);

  const cards = [
    {
      title: "Monthly Income",
      value: <FormatTaka amount={overview?.monthlyIncome || 0} />,
      change: overview?.incomeChange || "+0%",
      changeType: overview?.incomeChangeType || "positive",
      icon: TrendingUp,
      description: "vs last month",
    },
    {
      title: "Monthly Expenses",
      value: <FormatTaka amount={overview?.monthlyExpenses || 0} />,
      change: overview?.expensesChange || "+0%",
      changeType: overview?.expensesChangeType || "negative",
      icon: TrendingDown,
      description: "vs last month",
    },
    {
      title: "Savings Rate",
      value: overview?.savingsRate || "0%",
      change: overview?.savingsRateChange || "+0%",
      changeType: overview?.savingsRateChangeType || "positive",
      icon: Target,
      description: "improvement",
    },
  ];

  const [sliderRef] = useKeenSlider({
    slides: {
      perView: 2.1,
      spacing: 12,
    },
    breakpoints: {
      "(min-width: 768px)": {
        slides: { perView: 3, spacing: 24 },
      },
    },
  });

  return (
    <ResponsiveLayout>
      <div className="space-y-3 md:space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">
              {getGreeting()}, {user?.name?.split(" ")[0] || "User"}!{" "}
              <span>👋</span>
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              Here's your financial overview for today
            </p>
          </div>
          <div className="flex space-x-2">
            {/* <Button
              variant="outline"
              onClick={showTestNotification}
              className="hidden md:flex"
            >
              Test Notification
            </Button> */}
            <Button className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white hidden md:flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              This Month
            </Button>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-6">
          <OverviewCard
            title="Total Balance"
            value={<FormatTaka amount={overview?.totalBalance || 0} />}
            change={overview?.balanceChange || "+0%"}
            changeType={overview?.balanceChangeType || "positive"}
            icon={Wallet}
            description="from last month"
            className="col-span-2 md:col-span-1"
          />
          <OverviewCard
            title="Monthly Income"
            value={<FormatTaka amount={overview?.monthlyIncome || 0} />}
            change={overview?.incomeChange || "+0%"}
            changeType={overview?.incomeChangeType || "positive"}
            icon={TrendingUp}
            description="vs last month"
            className="hidden md:block"
          />
          <OverviewCard
            title="Monthly Expenses"
            value={<FormatTaka amount={overview?.monthlyExpenses || 0} />}
            change={overview?.expensesChange || "+0%"}
            changeType={overview?.expensesChangeType || "negative"}
            icon={TrendingDown}
            description="vs last month"
            className="hidden md:block"
          />
          <OverviewCardTwo
            title="Monthly Income"
            value={<FormatTaka amount={overview?.monthlyIncome || 0} />}
            change={overview?.incomeChange || "+0%"}
            changeType={overview?.incomeChangeType || "positive"}
            icon={TrendingUp}
            description="vs last month"
            className="md:hidden"
          />
          <OverviewCardTwo
            title="Monthly Expenses"
            value={<FormatTaka amount={overview?.monthlyExpenses || 0} />}
            change={overview?.expensesChange || "+0%"}
            changeType={overview?.expensesChangeType || "negative"}
            icon={TrendingDown}
            description="vs last month"
            className="md:hidden"
          />
          <OverviewCard
            title="Savings Rate"
            value={overview?.savingsRate || "0%"}
            change={overview?.savingsRateChange || "+0%"}
            changeType={overview?.savingsRateChangeType || "positive"}
            icon={Target}
            description="improvement"
            className="hidden md:block"
          />
        </div>

        {/* Mobile: Keen Slider Carousel */}
        {/* <div className="block md:hidden mt-1">
          {!showAll ? (
            <>
              <div ref={sliderRef} className="keen-slider">
                {cards.map((card, idx) => (
                  <div className="keen-slider__slide" key={idx}>
                    <OverviewCardTwo {...card} className=" max-w-xs mx-auto" />
                  </div>
                ))}
              </div>
              <Button
                variant="ghost" // or "outline" if that's what you use for View All
                size="sm" // or "sm" to match the other button
                className="mt-2 w-full flex text-left hover:bg-transparent hover:text-blue-400" 
                onClick={() => setShowAll(true)}
              >
                <ArrowDown className="h-4 w-4" />
                View All
              </Button>
            </>
          ) : (
            <div className="space-y-4">
              {cards.map((card, idx) => (
                <OverviewCard key={idx} {...card} className="w-full" />
              ))}
              <Button
                variant="ghost" // or "outline" if that's what you use for View All
                size="sm" // or "sm" to match the other button
                className="mt-2 w-full flex text-left hover:bg-transparent hover:text-blue-400" 
                onClick={() => setShowAll(false)}
              >
                <ArrowUp className="h-4 w-4" />
                Collapse
              </Button>
            </div>
          )}
        </div> */}

        {/* Account Balances Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Account Balances
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <a href="/accounts">
                <Eye className="h-4 w-4 mr-2" />
                View All
              </a>
            </Button>
          </div>

          {accountsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {Array(4)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    className="h-32 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-xl"
                  ></div>
                ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
              {accounts && accounts.length > 0 ? (
                accounts.slice(0, 4).map((account) => {
                  const IconComponent = getAccountIcon(account.type);
                  const colorClass = getAccountColor(account.type);

                  return (
                    <GlassCard
                      key={account.id}
                      variant="premium"
                      className="hover:shadow-premium px-3 py-2 md:p-4 transition-all duration-300 border dark:border-gray-700"
                    >
                      <div className="flex items-center h-8 justify-between mb-1 md:mb-4">
                        <div
                          className={`h-12 w-12 ${colorClass}/10 dark:${colorClass}/20 rounded-xl flex items-center justify-start`}
                        >
                          <IconComponent
                            className={`h-6 w-6 md:h-8 md:w-8 flex text-gray-700 dark:text-gray-300`}
                          />
                        </div>
                        <Badge
                          variant="outline"
                          className="text-[0.6rem] md:text-xs capitalize"
                        >
                          {account.type}
                        </Badge>
                      </div>

                      <div className="space-y-0 md:space-y-2">
                        <h3
                          className="font-medium text-sm md:text-base text-gray-900 dark:text-gray-100 truncate"
                          title={account.name}
                        >
                          {account.name}
                        </h3>
                        <div className="space-y-1">
                          <div
                            className={cn(
                              "text-xl md:text-2xl font-bold",
                              (account.balance?.current ??
                                account.balance ??
                                0) >= 0
                                ? "text-finmate-secondary"
                                : "text-red-500",
                            )}
                          >
                            {(account.balance?.current ??
                              account.balance ??
                              0) < 0 ? (
                              <span>
                                -
                                <FormatTaka
                                  amount={Math.abs(
                                    account.balance?.current ??
                                      account.balance ??
                                      0,
                                  )}
                                />
                              </span>
                            ) : (
                              <FormatTaka
                                amount={
                                  account.balance?.current ??
                                  account.balance ??
                                  0
                                }
                              />
                            )}
                          </div>
                          <div className="text-[0.6rem] md:text-xs text-gray-500 dark:text-gray-400">
                            Last updated:{" "}
                            {account.lastSyncAt
                              ? new Date(
                                  account.lastSyncAt,
                                ).toLocaleDateString()
                              : "Never"}
                          </div>
                        </div>
                      </div>
                    </GlassCard>
                  );
                })
              ) : (
                <div className="col-span-full text-center py-8">
                  <Building2 className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
                  <p className="text-gray-600 dark:text-gray-300">
                    No accounts found. Add your first account to get started.
                  </p>
                  <Button className="mt-4" asChild>
                    <a href="/accounts">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Account
                    </a>
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <QuickActions />

        {/* Recent Transactions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
              Recent Transactions
            </h2>
            <Button variant="ghost" size="sm" asChild>
              <a href="/transactions">
                <Eye className="h-4 w-4 mr-2" />
                View All
              </a>
            </Button>
          </div>

          <GlassCard variant="premium" className="hover:scale-[1.00]">
            {isLoading ? (
              <div className="space-y-4">
                {Array(5)
                  .fill(0)
                  .map((_, i) => (
                    <div
                      key={i}
                      className="h-16 bg-gray-200 dark:bg-gray-700 animate-pulse rounded-lg"
                    ></div>
                  ))}
              </div>
            ) : recentTransactions && recentTransactions.length > 0 ? (
              <div className="space-y-4">
                {recentTransactions.slice(0, 10).map((transaction) => {
                  return (
                    <div
                      key={transaction.id}
                      className="flex flex-col p-4 border border-gray-100 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                    <div className="flex items-center w-full">
                      {/* Icon */}
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${
                          transaction.type === "income"
                            ? "bg-green-100 dark:bg-green-900"
                            : transaction.type === "expense"
                              ? "bg-red-100 dark:bg-red-900"
                              : "bg-blue-100 dark:bg-blue-900"
                        }`}
                      >
                        {transaction.type === "income"
                          ? "💰"
                          : transaction.type === "expense"
                            ? "💸"
                            : "🔄"}
                      </div>
                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm md:text-base text-gray-900 dark:text-gray-100 truncate">
                          {transaction.description}
                        </h3>
                        <div className="flex flex-col items-start md:flex-row md:items-center md:gap-2">
                          <div className="text-sm text-gray-500 dark:text-gray-400 truncate">
                            {transaction.category?.primary || transaction.category || 'Uncategorized'}
                          </div>
                          <span className="text-gray-500 dark:text-gray-100 hidden md:block"> • </span>
                          <div className="text-xs md:text-sm text-gray-500 dark:text-gray-400">
                            {new Date(transaction.date).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      {/* Amount */}
                      <div className="ml-4 text-right flex-shrink-0">
                        <div
                          className={`font-semibold md:text-lg ${
                            transaction.type === "expense"
                              ? "text-red-500"
                              : transaction.amount > 0
                                ? "text-finmate-secondary"
                                : "text-gray-900 dark:text-gray-100"
                          }`}
                        >
                          {transaction.type === "expense" ? "-" : ""}
                          <FormatTaka amount={Math.abs(transaction.amount)} />
                        </div>
                        {/* Account and time info below, always under the amount/details row */}
                        <div className="flex flex-col items-end text-right mt-1">
                          <div className="text-[0.6rem] md:text-xs text-gray-500 dark:text-gray-400 truncate">
                            {transaction.accountName || "Unknown account"}
                          </div>
                          <div className="text-xs text-gray-400 mt-0.5">
                            {transaction.created_at
                              ? new Date(
                                  transaction.created_at,
                                ).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                  second: "2-digit",
                                  hour12: false,
                                })
                              : ""}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              </div>
            ) : (
              <div className="text-center py-8">
                <CreditCard className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-3" />
                <p className="text-gray-600 dark:text-gray-300">
                  No recent transactions found.
                </p>
                <Button className="mt-4">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Transaction
                </Button>
              </div>
            )}
          </GlassCard>
        </div>
      </div>
    </ResponsiveLayout>
  );
};

export default Dashboard;
