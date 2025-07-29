import React, { useState } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Target, Plus, TrendingUp, Calendar, Trash2, Edit, PlusCircle, Sparkles } from "lucide-react";
import { CreateGoalModal } from "@/components/modals/CreateGoalModal";
import { DeleteConfirmationModal } from "@/components/modals/DeleteConfirmationModal";
import { AiSuggestionsModal } from "@/components/modals/AiSuggestionsModal";
import { useGoals } from "@/hooks/useApi";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from 'date-fns';
import FormatTaka from "@/components/ui/FormatTaka";
import { useToast } from "@/hooks/use-toast";
import { goalsAPI } from "@/services/api";

const Goals = () => {
  const [isCreateGoalModalOpen, setIsCreateGoalModalOpen] = useState(false);
  const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isAiSuggestionsModalOpen, setIsAiSuggestionsModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [goalToDelete, setGoalToDelete] = useState(null);
  const [isLoadingAiSuggestions, setIsLoadingAiSuggestions] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState("");
  const { goals, isLoading, createGoal, updateGoal, deleteGoal, addContribution, refetch } = useGoals();
  const { toast } = useToast();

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

  const handleDeleteGoal = (goal) => {
    setGoalToDelete(goal);
    setIsDeleteModalOpen(true);
  };

  const confirmDeleteGoal = () => {
    if (goalToDelete) {
      deleteGoal(goalToDelete.id, {
        onSuccess: () => {
          setGoalToDelete(null);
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

  const handleGetAiSuggestions = async () => {
    try {
      setIsLoadingAiSuggestions(true);
      setAiSuggestions("");
      setIsAiSuggestionsModalOpen(true);
      
      // Call backend endpoint for AI suggestions
      const response = await goalsAPI.getAiSuggestions();
      
      // Set the suggestions to display in the modal
      setAiSuggestions(response.suggestions || "No suggestions available at this time.");
    } catch (error) {
      console.error("Error getting AI suggestions:", error);
      setAiSuggestions("Failed to get AI suggestions. Please try again.");
    } finally {
      setIsLoadingAiSuggestions(false);
    }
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
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Goals
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1 text-sm sm:text-base">
              Track progress towards your financial goals
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
              onClick={handleGetAiSuggestions}
              disabled={isLoadingAiSuggestions}
            >
              <Sparkles className="h-4 w-4 mr-2 text-amber-500" />
              AI Suggestions
            </Button>
            <Button
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white w-full sm:w-auto dark:from-finmate-primary/80 dark:to-finmate-secondary/80 dark:text-white"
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
        </div>

        {isLoading ? (
          // Loading state
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="p-5 space-y-4 bg-white dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700">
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
                <Card key={goal.id} className="p-5 space-y-4 bg-white dark:bg-gray-800 dark:from-gray-900/80 dark:to-gray-800/80 border border-gray-100 dark:border-gray-700">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{goal.name}</h3>
                    <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200 font-medium">
                      {goal.category || 'Savings'}
                    </span>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-sm">
                      <span className="dark:text-gray-200"><FormatTaka amount={goal.current_amount} /> of <FormatTaka amount={goal.target_amount} /></span>
                      <span className={`font-medium ${isComplete ? 'text-green-500 dark:text-green-400' : 'text-blue-500 dark:text-blue-400'}`}> 
                        {Math.min(100, percentComplete).toFixed(0)}%
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(100, percentComplete)} 
                      className="h-2 bg-blue-100 dark:bg-blue-900/30"
                      indicatorClassName={isComplete ? 'bg-green-500 dark:bg-green-400' : 'bg-blue-500 dark:bg-blue-400'}
                    />
                  </div>
                  
                  <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                    <span>Target: {formatDate(goal.target_date)}</span>
                    <span>{calculateTimeRemaining(goal.target_date)}</span>
                  </div>
                  
                  {goal.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 border-t border-gray-100 dark:border-gray-700 pt-2">{goal.description}</p>
                  )}
                  
                  <div className="flex justify-between pt-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="text-xs h-8 dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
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
                        className="h-8 w-8 p-0 dark:text-gray-300 dark:hover:bg-gray-800"
                        onClick={() => handleEditGoal(goal)}
                      >
                        <Edit className="h-4 w-4" />
                        <span className="sr-only">Edit</span>
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
                        onClick={() => handleDeleteGoal(goal)}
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
          <GlassCard variant="premium" className="text-center py-12 sm:py-20 dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 dark:border-gray-700">
            <Target className="h-12 w-12 sm:h-16 sm:w-16 text-finmate-primary dark:text-finmate-primary-light mx-auto mb-4 sm:mb-6" />
            <h3 className="text-2xl md:text-3xl font-semibold text-gray-900 dark:text-white mb-3 sm:mb-4">
              Savings Goals
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6 sm:mb-8 max-w-md mx-auto text-sm sm:text-base px-4">
              Set up savings goals with target amounts and deadlines. Track your
              progress with visual indicators and celebrate milestones.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center space-y-3 sm:space-y-0 sm:space-x-4 px-4">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full sm:w-auto dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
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
        isContribution={false}
      />
      
      <CreateGoalModal
        isOpen={isContributionModalOpen}
        onClose={() => {
          setIsContributionModalOpen(false);
          setSelectedGoal(null);
        }}
        onSubmit={() => {}} // Not used for contribution
        goal={selectedGoal}
        isContribution={true}
        onAddContribution={(contributionData) => handleAddContribution(selectedGoal?.id, contributionData)}
      />

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setGoalToDelete(null);
        }}
        onConfirm={confirmDeleteGoal}
        title="Delete Goal"
        description="Are you sure you want to delete this goal? This action cannot be undone."
        itemName={goalToDelete?.name}
      />
      
      <AiSuggestionsModal
        isOpen={isAiSuggestionsModalOpen}
        onClose={() => setIsAiSuggestionsModalOpen(false)}
        suggestions={aiSuggestions}
        isLoading={isLoadingAiSuggestions}
      />
    </ResponsiveLayout>
  );
};

export default Goals;
