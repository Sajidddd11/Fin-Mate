import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Target, Plus, TrendingUp, Calendar, Trash2, Edit, PlusCircle } from "lucide-react";
import { CreateGoalModal } from "@/components/modals/CreateGoalModal";
import { useGoals } from "@/hooks/useApi";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const Goals = () => {
  const [isCreateGoalModalOpen, setIsCreateGoalModalOpen] = useState(false);
  const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const { goals, isLoading, createGoal, updateGoal, deleteGoal, addContribution, refetch } = useGoals();

  const handleCreateGoal = (goalData) => {
    createGoal(goalData, {
      onSuccess: () => {
        setIsCreateGoalModalOpen(false);
        refetch();
      }
    });
  };

  const handleUpdateGoal = (goalData) => {
    if (!selectedGoal) return;
    
    updateGoal({
      id: selectedGoal.id,
      data: goalData
    }, {
      onSuccess: () => {
        setSelectedGoal(null);
        setIsCreateGoalModalOpen(false);
        refetch();
      }
    });
  };

  const handleDeleteGoal = (id) => {
    if (window.confirm("Are you sure you want to delete this goal?")) {
      deleteGoal(id, {
        onSuccess: () => {
          refetch();
        }
      });
    }
  };

  const handleEditGoal = (goal) => {
    setSelectedGoal(goal);
    setIsCreateGoalModalOpen(true);
  };

  const handleAddContribution = (goalId, contributionData) => {
    addContribution({
      id: goalId,
      data: contributionData
    }, {
      onSuccess: () => {
        setSelectedGoal(null);
        setIsContributionModalOpen(false);
        refetch();
      }
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    }).format(date);
  };

  const calculateTimeRemaining = (targetDate) => {
    const now = new Date();
    const target = new Date(targetDate);
    const diffTime = target - now;
    
    // If the target date is in the past
    if (diffTime < 0) {
      return 'Expired';
    }
    
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 365) {
      const years = Math.floor(diffDays / 365);
      const months = Math.floor((diffDays % 365) / 30);
      return `${years}y ${months}m left`;
    } else if (diffDays > 30) {
      const months = Math.floor(diffDays / 30);
      const days = diffDays % 30;
      return `${months}m ${days}d left`;
    } else {
      return `${diffDays} days left`;
    }
  };

  return (
    <ResponsiveLayout>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
              Goals
            </h1>
            <p className="text-gray-600 mt-1 text-sm sm:text-base">
              Track progress towards your financial goals
            </p>
          </div>
          <Button
            className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white w-full sm:w-auto"
            size="sm"
            onClick={() => {
              setSelectedGoal(null);
              setIsCreateGoalModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Goal
          </Button>
        </div>

        {isLoading ? (
          // Loading state
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5 space-y-4">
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
        ) : goals && goals.length > 0 ? (
          // Goals list
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {goals.map((goal) => {
              const percentComplete = (goal.current_amount / goal.target_amount) * 100;
              const isComplete = percentComplete >= 100;
              
              return (
                <Card key={goal.id} className="p-5 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-gray-900">{goal.name}</h3>
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800 font-medium">
                      {goal.category || 'Savings'}
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-sm">
                      <span>{formatCurrency(goal.current_amount)} of {formatCurrency(goal.target_amount)}</span>
                      <span className={`font-medium ${isComplete ? 'text-green-500' : 'text-blue-500'}`}>
                        {Math.min(100, percentComplete).toFixed(0)}%
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(100, percentComplete)} 
                      className="h-2 bg-blue-100"
                      indicatorClassName={isComplete ? 'bg-green-500' : 'bg-blue-500'}
                    />
                  </div>
                  
                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>Target: {formatDate(goal.target_date)}</span>
                    <span>{calculateTimeRemaining(goal.target_date)}</span>
                  </div>
                  
                  {goal.description && (
                    <p className="text-sm text-gray-600 border-t pt-2">{goal.description}</p>
                  )}
                  
                  <div className="flex justify-between pt-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => {
                        setSelectedGoal(goal);
                        setIsContributionModalOpen(true);
                      }}
                    >
                      <PlusCircle className="h-3 w-3 mr-1" />
                      Add Contribution
                    </Button>
                    <div className="flex space-x-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleEditGoal(goal)}
                      >
                        <Edit className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => handleDeleteGoal(goal.id)}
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
          <GlassCard variant="premium" className="text-center py-12 sm:py-20">
            <Target className="h-12 w-12 sm:h-16 sm:w-16 text-finmate-primary mx-auto mb-4 sm:mb-6" />
            <h3 className="text-xl sm:text-2xl font-semibold text-gray-900 mb-3 sm:mb-4">
              Savings Goals
            </h3>
            <p className="text-gray-600 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base px-4">
              Set up savings goals with target amounts and deadlines. Track your
              progress with visual indicators and celebrate milestones.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4 px-4">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full sm:w-auto"
                onClick={() => setIsCreateGoalModalOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Goal
              </Button>
            </div>
          </GlassCard>
        )}
      </div>

      <CreateGoalModal
        isOpen={isCreateGoalModalOpen}
        onClose={() => {
          setIsCreateGoalModalOpen(false);
          setSelectedGoal(null);
        }}
        onSubmit={selectedGoal ? handleUpdateGoal : handleCreateGoal}
        goal={selectedGoal}
        isContribution={isContributionModalOpen}
        onAddContribution={(contributionData) => handleAddContribution(selectedGoal?.id, contributionData)}
      />
    </ResponsiveLayout>
  );
};

export default Goals;
