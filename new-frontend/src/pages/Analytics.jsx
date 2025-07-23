import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { BarChart3, PieChart, TrendingUp, Download, Calendar, ChevronDown } from "lucide-react";
import { ExportReportModal } from "@/components/modals/ExportReportModal";
import { useAnalytics } from "@/hooks/useApi";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import FormatTaka from "@/components/ui/FormatTaka";

const Analytics = () => {
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [timeRange, setTimeRange] = useState("month");
  
  // Get analytics data from the API
  const { 
    spendingBreakdown, 
    incomeVsExpenses, 
    isLoading 
  } = useAnalytics({ period: timeRange });

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${value.toFixed(1)}%`;
  };

  // Generate random colors for chart segments
  const getColorForIndex = (index) => {
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-yellow-500',
      'bg-purple-500',
      'bg-pink-500',
      'bg-indigo-500',
      'bg-red-500',
      'bg-orange-500',
      'bg-teal-500',
      'bg-cyan-500'
    ];
    return colors[index % colors.length];
  };

  return (
    <ResponsiveLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Analytics
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1 text-sm sm:text-base">
              Insights and reports on your financial data
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              value={timeRange}
              onValueChange={setTimeRange}
            >
              <SelectTrigger className="w-[180px] dark:bg-gray-900/60 dark:text-white dark:border-gray-700">
                <div className="flex items-center">
                  <Calendar className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Select period" />
                </div>
              </SelectTrigger>
              <SelectContent className="dark:bg-gray-900 dark:border-gray-700">
                <SelectItem value="month" className="dark:text-white dark:hover:bg-gray-800">Last Month</SelectItem>
                <SelectItem value="quarter" className="dark:text-white dark:hover:bg-gray-800">Last Quarter</SelectItem>
                <SelectItem value="year" className="dark:text-white dark:hover:bg-gray-800">Last Year</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => setIsExportModalOpen(true)}
              className="w-full sm:w-auto dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

        {isLoading ? (
          // Loading state
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5 space-y-4 bg-white dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700">
              <Skeleton className="h-6 w-1/2" />
              <div className="space-y-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            </Card>
            <Card className="p-5 space-y-4 bg-white  dark:border-gray-700 dark:bg-gray-800 dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 ">
              <Skeleton className="h-6 w-1/2" />
              <div className="grid grid-cols-3 gap-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
              <Skeleton className="h-8 w-full" />
            </Card>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Spending Breakdown */}
            <Card className="p-5 bg-white dark:bg-gray-800 dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Spending Breakdown</h2>
                <PieChart className="h-5 w-5 text-gray-500 dark:text-gray-400" />
              </div>
              
              {spendingBreakdown?.categories?.length > 0 ? (
                <div className="space-y-3">
                   {spendingBreakdown.categories
                    .sort((a, b) => {
                      // Special handling to ensure "Other" and "Uncategorized" appear at the end
                      if (a.category === "Other") return 1;
                      if (b.category === "Other") return -1;
                      if (a.category === "Uncategorized") return 1;
                      if (b.category === "Uncategorized") return -1;
                      // Otherwise sort by amount (highest first)
                      return b.amount - a.amount;
                    })
                    .slice(0, 7)
                    .map((category, index) => (
                    <div key={category.category} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="dark:text-gray-200">{category.category}</span>
                        <div className="flex items-center space-x-2">
                          <span className="font-medium dark:text-gray-200"><FormatTaka amount={category.amount} /></span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">({formatPercentage(category.percentage)})</span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                        <div 
                          className={`${getColorForIndex(index)} h-2 rounded-full`} 
                          style={{ width: `${Math.min(100, category.percentage)}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                  
                  <div className="pt-3 mt-3 border-t border-gray-100 dark:border-gray-700">
                    <div className="flex justify-between font-medium">
                      <span className="dark:text-gray-200">Total Spent</span>
                      <span className="dark:text-gray-200"><FormatTaka amount={spendingBreakdown.totalSpent || 0} /></span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500 dark:text-gray-400">
                  <BarChart3 className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No spending data available for this period</p>
                </div>
              )}
            </Card>
            
            {/* Income vs Expenses */}
            <Card className="p-5 bg-white dark:bg-gray-800 dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Income vs Expenses</h2>
                <TrendingUp className="h-5 w-5 text-gray-500 dark:text-gray-400" />
              </div>
              
              {incomeVsExpenses?.summary ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                      <p className="text-xs text-green-700 dark:text-green-300 mb-1">Income</p>
                      <p className="font-semibold text-green-700 dark:text-green-300"><FormatTaka amount={incomeVsExpenses.summary.totalIncome || 0} /></p>
                    </div>
                    <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg">
                      <p className="text-xs text-red-700 dark:text-red-300 mb-1">Expenses</p>
                      <p className="font-semibold text-red-700 dark:text-red-300"><FormatTaka amount={incomeVsExpenses.summary.totalExpenses || 0} /></p>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                      <p className="text-xs text-blue-700 dark:text-blue-300 mb-1">Savings</p>
                      <p className="font-semibold text-blue-700 dark:text-blue-300"><FormatTaka amount={incomeVsExpenses.summary.netSavings || 0} /></p>
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="dark:text-gray-200">Savings Rate</span>
                      <span className="font-medium dark:text-gray-200">{formatPercentage(incomeVsExpenses.summary.savingsRate || 0)}</span>
                    </div>
                    <Progress 
                      value={Math.min(100, incomeVsExpenses.summary.savingsRate || 0)} 
                      className="h-2 bg-gray-100 dark:bg-gray-800"
                      indicatorClassName="bg-blue-500 dark:bg-blue-400"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {incomeVsExpenses.summary.savingsRate >= 20 
                        ? "Great job! You're saving a healthy portion of your income."
                        : incomeVsExpenses.summary.savingsRate > 0
                          ? "You're saving, but there might be room for improvement."
                          : "Consider reducing expenses to increase your savings rate."}
                    </p>
                  </div>
                  
                  {incomeVsExpenses.periods && incomeVsExpenses.periods.length > 0 && (
                    <div className="pt-3 border-t border-gray-100 dark:border-gray-700">
                      <h3 className="text-sm font-medium mb-2 dark:text-gray-200">Period Breakdown</h3>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {incomeVsExpenses.periods.map((period) => (
                          <div key={period.period} className="flex justify-between text-xs">
                            <span className="dark:text-gray-300">{period.period}</span>
                            <div className="space-x-3">
                              <span className="text-green-600 dark:text-green-300">+{<FormatTaka amount={period.income} />}</span>
                              <span className="text-red-600 dark:text-red-300">-{<FormatTaka amount={period.expenses} />}</span>
                              <span className={period.net >= 0 ? "text-blue-600 dark:text-blue-300" : "text-red-600 dark:text-red-300"}>
                                {period.net >= 0 ? "+" : ""}{<FormatTaka amount={period.net} />}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="py-8 text-center text-gray-500 dark:text-gray-400">
                  <TrendingUp className="h-12 w-12 mx-auto mb-3 opacity-30" />
                  <p>No income and expense data available for this period</p>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Net Worth & Trends - These would be added in a future update */}
        <GlassCard variant="premium" className="text-center py-10 sm:py-16 dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 dark:border-gray-700">
          <BarChart3 className="h-12 w-12 sm:h-16 sm:w-16 text-finmate-info dark:text-finmate-info-light mx-auto mb-4 sm:mb-6" />
          <h3 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">
            Advanced Analytics
          </h3>
          <p className="text-gray-600 dark:text-gray-300 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base px-4">
            Unlock advanced features like net worth tracking, trend analysis, and personalized financial insights.
          </p>
        </GlassCard>
      </div>

      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </ResponsiveLayout>
  );
};

export default Analytics;
