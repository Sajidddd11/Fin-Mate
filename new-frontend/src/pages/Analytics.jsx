import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PieChart, TrendingUp, Calendar, BarChart3, DollarSign } from "lucide-react";
import { useAnalytics } from "@/hooks/useApi";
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
  const [timeRange, setTimeRange] = useState("month");
  const [averageTimeRange, setAverageTimeRange] = useState("quarter");
  
  // Get analytics data from the API
  const { 
    spendingBreakdown, 
    incomeVsExpenses, 
    isLoading 
  } = useAnalytics({ period: timeRange });

  // Get data for averages with different time range
  const { 
    spendingBreakdown: averageSpending, 
    incomeVsExpenses: averageIncome, 
    isLoading: isLoadingAverages 
  } = useAnalytics({ period: averageTimeRange });

  const formatPercentage = (value) => {
    return `${value.toFixed(1)}%`;
  };

  // Generate colors for chart segments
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

  // Calculate averages based on time range
  const calculateAverages = () => {
    if (!averageSpending || !averageIncome || !averageIncome.periods || averageIncome.periods.length === 0) {
      return { categories: [], averageIncome: 0 };
    }
    
    // Determine the actual number of months based on the selected time range
    let numMonths;
    switch(averageTimeRange) {
      case 'month':
        numMonths = 1;
        break;
      case 'quarter':
        numMonths = 3;
        break;
      case 'year':
        numMonths = 12;
        break;
      default:
        numMonths = 1;
    }
    
    // For income calculation
    let avgIncome = 0;
    
    // If we have period data (which could be daily, weekly, or monthly depending on the selected range)
    if (averageIncome.summary && averageIncome.summary.totalIncome) {
      // Use the summary data for more accurate calculation
      avgIncome = averageIncome.summary.totalIncome / numMonths;
    } else if (averageIncome.periods && averageIncome.periods.length > 0) {
      // If we only have period data, calculate based on that
      // Note: This might not be accurate if periods aren't months
      const totalIncome = averageIncome.periods.reduce((sum, period) => sum + period.income, 0);
      avgIncome = totalIncome / numMonths;
    }
    
    // For category averages
    const averageCategories = [];
    
    if (averageSpending && averageSpending.categories) {
      // Calculate monthly average for each category
      averageSpending.categories.forEach(category => {
        const averageAmount = parseFloat((category.amount / numMonths).toFixed(2));
        
        averageCategories.push({
          category: category.category,
          averageAmount,
          totalAmount: category.amount,
          percentage: category.percentage // Keep the percentage for reference
        });
      });
    }
    
    return {
      categories: averageCategories,
      averageIncome: parseFloat(avgIncome.toFixed(2)),
      numMonths,
      timeRange: averageTimeRange // Include the time range for reference
    };
  };

  const averages = calculateAverages();

  return (
    <ResponsiveLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Analytics
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1 text-sm sm:text-base">
              Insights on your financial data
            </p>
          </div>
          <div>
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
                <SelectItem value="month" className="dark:text-white dark:hover:bg-gray-800">Current Month</SelectItem>
                <SelectItem value="quarter" className="dark:text-white dark:hover:bg-gray-800">Last 3 Months</SelectItem>
                <SelectItem value="year" className="dark:text-white dark:hover:bg-gray-800">Last 12 Months</SelectItem>
              </SelectContent>
            </Select>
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
                  <div className="grid grid-cols-3 gap-2 md:gap-4 text-center">
                    <div className="p-3 bg-green-50 dark:bg-green-900/30 rounded-lg">
                      <p className="text-xs text-green-700 dark:text-green-300 mb-1">Income</p>
                      <p className="font-semibold text-xs md:text-base text-green-700 dark:text-green-300"><FormatTaka amount={incomeVsExpenses.summary.totalIncome || 0} /></p>
                    </div>
                    <div className="p-3 bg-red-50 dark:bg-red-900/30 rounded-lg">
                      <p className="text-xs text-red-700 dark:text-red-300 mb-1">Expenses</p>
                      <p className="font-semibold text-xs md:text-base text-red-700 dark:text-red-300"><FormatTaka amount={incomeVsExpenses.summary.totalExpenses || 0} /></p>
                    </div>
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/30 rounded-lg">
                      <p className="text-xs text-blue-700 dark:text-blue-300 mb-1">Savings</p>
                      <p className="font-semibold text-xs md:text-base text-blue-700 dark:text-blue-300"><FormatTaka amount={incomeVsExpenses.summary.netSavings || 0} /></p>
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
                  <p>No income and expense data available for this period</p>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Average Counter Section */}
        <Card className="p-5 bg-white dark:bg-gray-800 dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Average Spending & Income</h2>
            <div>
              <Select
                value={averageTimeRange}
                onValueChange={setAverageTimeRange}
              >
                <SelectTrigger className="w-[140px] dark:bg-gray-900/60 dark:text-white dark:border-gray-700">
                  <div className="flex items-center">
                    <Calendar className="mr-2 h-4 w-4" />
                    <SelectValue placeholder="Select period" />
                  </div>
                </SelectTrigger>
                <SelectContent className="dark:bg-gray-900 dark:border-gray-700">
                  <SelectItem value="month" className="dark:text-white dark:hover:bg-gray-800">1 Month</SelectItem>
                  <SelectItem value="quarter" className="dark:text-white dark:hover:bg-gray-800">3 Months</SelectItem>
                  <SelectItem value="year" className="dark:text-white dark:hover:bg-gray-800">12 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {isLoadingAverages ? (
            <div className="space-y-4">
              <Skeleton className="h-6 w-1/3" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Average Income Card */}
              <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
                <div className="flex items-center mb-3">
                  <DollarSign className="h-5 w-5 text-green-500 mr-2" />
                  <h3 className="font-medium text-gray-900 dark:text-white">Average Monthly Income</h3>
                </div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  <FormatTaka amount={averages.averageIncome} />
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-2">
                    per month
                  </span>
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Based on total income over {averages.numMonths} {averages.numMonths === 1 ? 'month' : 'months'}
                  {averages.timeRange === 'month' ? ' (current month)' : 
                   averages.timeRange === 'quarter' ? ' (last 3 months)' : 
                   averages.timeRange === 'year' ? ' (last 12 months)' : ''}
                </div>
              </div>

              {/* Average Expenses by Category */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center">
                  <BarChart3 className="h-5 w-5 text-gray-500 mr-2" />
                  Average Monthly Expenses by Category
                </h3>
                
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-4">
                  Monthly averages calculated from total spending over {averages.numMonths} {averages.numMonths === 1 ? 'month' : 'months'}
                  {averages.timeRange === 'month' ? ' (current month)' : 
                   averages.timeRange === 'quarter' ? ' (last 3 months)' : 
                   averages.timeRange === 'year' ? ' (last 12 months)' : ''}
                </div>
                <div className="space-y-3">
                  {averages.categories.length > 0 ? (
                    averages.categories
                      .sort((a, b) => b.averageAmount - a.averageAmount)
                      .slice(0, 5)
                      .map((category, index) => (
                        <div key={category.category} className="flex items-center justify-between">
                          <div className="flex items-center">
                            <div className={`w-3 h-3 rounded-full ${getColorForIndex(index)} mr-2`}></div>
                            <span className="text-sm dark:text-gray-200">{category.category}</span>
                          </div>
                          <span className="font-medium dark:text-gray-200">
                            <FormatTaka amount={category.averageAmount} />
                            <span className="text-xs text-gray-500 dark:text-gray-400 ml-1">
                              /month
                            </span>
                          </span>
                        </div>
                      ))
                  ) : (
                    <div className="text-center text-gray-500 dark:text-gray-400 py-4">
                      No expense data available for this period
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </Card>
      </div>
    </ResponsiveLayout>
  );
};

export default Analytics;
