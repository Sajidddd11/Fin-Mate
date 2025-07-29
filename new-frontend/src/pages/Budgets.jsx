import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Wallet, Plus, BarChart3, AlertCircle, Trash2, Edit, AlertTriangle, PieChart, RefreshCw } from "lucide-react";
import { CreateBudgetModal } from "@/components/modals/CreateBudgetModal";
import { useBudgets } from "@/hooks/useApi";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format } from 'date-fns';
import FormatTaka from "@/components/ui/FormatTaka";

// Category mapping for display purposes
const categoryLabels = {
  all: "All Categories",
  food: "Food & Dining",
  shopping: "Shopping",
  housing: "Housing",
  transportation: "Transportation",
  utilities: "Bills & Utilities",
  entertainment: "Entertainment",
  healthcare: "Healthcare",
  education: "Education",
  personal: "Personal Care",
  gift: "Gifts & Donations",
  other_expense: "Other",
};

const Budgets = () => {
  const [isCreateBudgetModalOpen, setIsCreateBudgetModalOpen] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState(null);
  const [expandedBudget, setExpandedBudget] = useState(null);
  const { budgets, isLoading, createBudget, updateBudget, deleteBudget, refetch, getBudgetProgress, refreshBudgets } = useBudgets();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  const handleCreateBudget = (budgetData) => {
    createBudget(budgetData, {
      onSuccess: () => {
        setIsCreateBudgetModalOpen(false);
        refetch();
      }
    });
  };

  const handleUpdateBudget = (budgetData) => {
    if (!selectedBudget) return;
    
    updateBudget({
      id: selectedBudget.id,
      data: budgetData
    }, {
      onSuccess: () => {
        setSelectedBudget(null);
        setIsCreateBudgetModalOpen(false);
        refetch();
      }
    });
  };

  const handleDeleteBudget = (id) => {
    if (window.confirm("Are you sure you want to delete this budget?")) {
      deleteBudget(id, {
        onSuccess: () => {
          refetch();
        }
      });
    }
  };

  const handleEditBudget = (budget) => {
    setSelectedBudget(budget);
    setIsCreateBudgetModalOpen(true);
  };

  const toggleExpandBudget = (budgetId) => {
    if (expandedBudget === budgetId) {
      setExpandedBudget(null);
    } else {
      setExpandedBudget(budgetId);
      // Fetch detailed progress data when expanding an "all" category budget
      if (budgets.find(b => b.id === budgetId)?.category === 'all') {
        getBudgetProgress(budgetId);
      }
    }
  };

  const handleRefreshBudgets = async () => {
    try {
      setIsRefreshing(true);
      await refreshBudgets();
      toast({
        title: "Budgets refreshed",
        description: "All budget progress has been updated.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to refresh budgets. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <ResponsiveLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-gray-100">
              Budgets
            </h1>
            <p className="text-gray-600 mt-1 text-sm sm:text-base dark:text-gray-400">
              Set and track your monthly spending budgets
            </p>
          </div>
          <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={handleRefreshBudgets}
              disabled={isRefreshing}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? "Refreshing..." : "Refresh Budgets"}
            </Button>
            <Button
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white w-full sm:w-auto"
              size="sm"
              onClick={() => {
                setSelectedBudget(null);
                setIsCreateBudgetModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Budget
            </Button>
          </div>
        </div>

        {isLoading ? (
          // Loading state
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5 space-y-4 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex justify-between items-center">
                  <Skeleton className="h-6 w-1/2" />
                  <Skeleton className="h-6 w-1/4" />
                </div>
                <Skeleton className="h-2 w-full" />
                <div className="flex justify-between items-center">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-5 w-1/3" />
                </div>
              </Card>
            ))}
          </div>
        ) : budgets && budgets.length > 0 ? (
          // Budgets list
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {budgets.map((budget) => {
              const percentSpent = budget.spent / budget.amount * 100;
              const isOverBudget = percentSpent > 100;
              const isNearLimit = percentSpent >= budget.alert_threshold && percentSpent < 100;
              const isExpanded = expandedBudget === budget.id;
              const hasBreakdown = budget.category === 'all' && budget.progress?.categoryBreakdown;
              
              return (
                <Card key={budget.id} className="p-5 space-y-4 dark:border-gray-700 dark:bg-gray-800">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-gray-900 dark:text-gray-100">{budget.name}</h3>
                    <span className="text-sm font-medium dark:text-gray-400">
                      {budget.period === 'monthly' ? 'Monthly' : 
                       budget.period === 'weekly' ? 'Weekly' : 
                       budget.period === 'quarterly' ? 'Quarterly' : 'Yearly'}
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-sm">
                      <span className="dark:text-gray-300"><FormatTaka amount={budget.spent} /> of <FormatTaka amount={budget.amount} /></span>
                      <span className={`font-medium ${isOverBudget ? 'text-red-500' : isNearLimit ? 'text-amber-500' : 'text-green-500'}`}>{Math.min(100, percentSpent).toFixed(0)}%</span>
                    </div>
                    <Progress 
                      value={Math.min(100, percentSpent)} 
                      className={`h-2 ${isOverBudget ? 'bg-red-100 dark:bg-red-900/20' : isNearLimit ? 'bg-amber-100 dark:bg-amber-900/20' : 'bg-green-100 dark:bg-green-900/20'}`}
                      indicatorClassName={isOverBudget ? 'bg-red-500' : isNearLimit ? 'bg-amber-500' : 'bg-green-500'}
                    />
                  </div>
                  
                  {isOverBudget && (
                    <div className="bg-red-50 p-2 rounded-md flex items-center space-x-2 text-xs text-red-700 dark:bg-red-900/30 dark:text-red-300">
                      <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                      <span>You've exceeded your budget by <FormatTaka amount={budget.spent - budget.amount} /></span>
                    </div>
                  )}
                  
                  {isNearLimit && !isOverBudget && (
                    <div className="bg-amber-50 p-2 rounded-md flex items-center space-x-2 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <span>You're approaching your budget limit</span>
                    </div>
                  )}
                  
                  {/* Category breakdown for "All Categories" budgets */}
                  {isExpanded && hasBreakdown && (
                    <div className="mt-3 pt-3 border-t border-gray-100">
                      <h4 className="text-sm font-medium mb-2">Category Breakdown</h4>
                      <div className="space-y-2">
                        {budget.progress.categoryBreakdown.slice(0, 4).map((item) => (
                          <div key={item.category} className="flex items-center justify-between text-xs">
                            <div className="flex items-center">
                              <span className="text-gray-700 dark:text-gray-200">{categoryLabels[item.category] || item.category}</span>
                            </div>
                            <div className="flex items-center space-x-2">
                              <span className="text-gray-500 dark:text-gray-400"><FormatTaka amount={item.amount} /></span>
                              <span className="text-gray-700 font-medium dark:text-gray-200">{item.percentage.toFixed(0)}%</span>
                            </div>
                          </div>
                        ))}
                        {budget.progress.categoryBreakdown.length > 4 && (
                          <div className="text-xs text-gray-500 italic dark:text-gray-400">
                            + {budget.progress.categoryBreakdown.length - 4} more categories
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  <div className="flex justify-between pt-2">
                    <div className="flex items-center">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {categoryLabels[budget.category] || budget.category}
                      </span>
                      {budget.category === 'all' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 ml-1"
                          onClick={() => toggleExpandBudget(budget.id)}
                        >
                          <PieChart className="h-3.5 w-3.5" />
                          <span className="sr-only">
                            {isExpanded ? "Hide breakdown" : "Show breakdown"}
                          </span>
                        </Button>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleEditBudget(budget)}
                      >
                        <Edit className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => handleDeleteBudget(budget.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                        <span className="sr-only">Delete</span>
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          // Empty state
          <GlassCard variant="premium" className="text-center py-12 sm:py-20 dark:border-gray-700 dark:bg-gray-800">
            <Wallet className="h-12 w-12 sm:h-16 sm:w-16 text-finmate-secondary mx-auto mb-4 sm:mb-6" />
            <h3 className="text-2xl md:text-3xl font-semibold text-gray-900 mb-3 sm:mb-4 dark:text-gray-100">
              Budget Management
            </h3>
            <p className="text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base px-4 dark:text-gray-400">
              Create and monitor budgets with progress bars, alerts, and spending
              insights to stay on track with your financial goals.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4 px-4">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full sm:w-auto"
                onClick={() => setIsCreateBudgetModalOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Budget
              </Button>
            </div>
          </GlassCard>
        )}
      </div>

      <CreateBudgetModal
        isOpen={isCreateBudgetModalOpen}
        onClose={() => {
          setIsCreateBudgetModalOpen(false);
          setSelectedBudget(null);
        }}
        onSubmit={selectedBudget ? handleUpdateBudget : handleCreateBudget}
        budget={selectedBudget}
      />
    </ResponsiveLayout>
  );
};

export default Budgets;
