import React, { useState, useEffect, useMemo } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import {
  ArrowLeft,
  RefreshCw,
  Plus,
  ArrowDownUp,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  User,
  ShieldAlert,
  AlertCircle,
  Receipt,
  Coffee,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useParams } from "react-router-dom";
import { useBalanceTransactions, useHouseDetails, useHouseExpenses, useBalanceAdjustments } from "@/hooks/useApi";
import { format, parseISO } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import FormatTaka from "@/components/ui/FormatTaka";

const HouseBalance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("balances");
  const [balanceAction, setBalanceAction] = useState("add");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  // Form states
  const [formData, setFormData] = useState({
    user_id: "",
    to_user_id: "",
    amount: "",
    description: "",
  });
  
  const [errors, setErrors] = useState({});

  // Use the hooks
  const { house, isLoading: isLoadingHouse } = useHouseDetails(id);
  const { summary, refetch: refetchExpenses, isLoading: isLoadingExpenses } = useHouseExpenses(id);
  const { transactions, isLoading: isLoadingTransactions } = useBalanceTransactions(id);
  const { 
    combinedBalances, 
    adjustments,
    addBalance,
    reduceBalance,
    transferBalance,
    isLoading: isLoadingAdjustments,
    refetch: refetchAdjustments,
    isAdding,
    isReducing,
    isTransferring
  } = useBalanceAdjustments(id);

  // Calculate total final balance from member balances
  const totalFinalBalance = useMemo(() => {
    if (!summary?.member_balances || !Array.isArray(summary.member_balances)) {
      return 0;
    }
    
    return summary.member_balances.reduce((total, member) => {
      // Find the combined balance data for this member
      const combinedBalance = combinedBalances.find(b => b.user_id === member.user_id) || {
        adjusted_balance: 0
      };
      
      // Calculate original balance as expenses - contributions
      const originalBalance = (member.expenses || 0) - (member.contributions || 0);
      // Calculate final balance as original balance + adjusted balance
      const finalBalance = originalBalance + (combinedBalance.adjusted_balance || 0);
      
      return total + finalBalance;
    }, 0);
  }, [summary?.member_balances, combinedBalances]);

  // Check if current user is admin
  const [isAdmin, setIsAdmin] = useState(false);
  
  useEffect(() => {
    if (house && house.members) {
      // Get current user ID from localStorage
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      const currentUserId = currentUser?.id;
      
      // Check if current user is admin
      const userMember = house.members.find(member => member.user_id === currentUserId);
      setIsAdmin(userMember?.is_admin || false);
    }
  }, [house]);

  // Reset form data
  const resetForm = () => {
    setFormData({
      user_id: "",
      to_user_id: "",
      amount: "",
      description: "",
    });
    setErrors({});
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    
    if (balanceAction === "add" || balanceAction === "reduce") {
      if (!formData.user_id) {
        newErrors.user_id = "Member is required";
      }
    } else if (balanceAction === "transfer") {
      if (!formData.user_id) {
        newErrors.user_id = "From member is required";
      }
      if (!formData.to_user_id) {
        newErrors.to_user_id = "To member is required";
      }
      if (formData.user_id === formData.to_user_id) {
        newErrors.to_user_id = "From and To members must be different";
      }
    }
    
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = "Amount is required and must be greater than 0";
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle balance action submission
  const handleSubmit = () => {
    if (!validateForm()) return;
    
    if (balanceAction === "add") {
      addBalance({
        user_id: formData.user_id,
        amount: parseFloat(formData.amount),
        description: formData.description || "Balance added"
      });
    } else if (balanceAction === "reduce") {
      reduceBalance({
        user_id: formData.user_id,
        amount: parseFloat(formData.amount),
        description: formData.description || "Balance reduced"
      });
    } else if (balanceAction === "transfer") {
      transferBalance({
        from_user_id: formData.user_id,
        to_user_id: formData.to_user_id,
        amount: parseFloat(formData.amount),
        description: formData.description || "Balance transfer"
      });
    }
    
    setIsDialogOpen(false);
    resetForm();
    
    // Refetch data after transaction is created
    setTimeout(() => {
      refetchAdjustments();
      refetchExpenses();
    }, 1000);
  };

  // Get transaction type icon
  const getTransactionTypeIcon = (type) => {
    if (!type) return <DollarSign className="h-4 w-4" />;
    
    switch (type.toLowerCase()) {
      case "income":
        return <TrendingUp className="h-4 w-4 mr-1 text-green-500" />;
      case "expense":
        return <TrendingDown className="h-4 w-4 mr-1 text-red-500" />;
      case "transfer":
        return <ArrowDownUp className="h-4 w-4 mr-1 text-blue-500" />;
      default:
        return <DollarSign className="h-4 w-4 mr-1" />;
    }
  };

  // Get transaction badge color
  const getTransactionBadgeClass = (type) => {
    if (!type) return "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700";
    
    switch (type.toLowerCase()) {
      case "income":
        return "bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800";
      case "expense":
        return "bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800";
      case "transfer":
        return "bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800";
      default:
        return "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700";
    }
  };

  // Get initials from name
  const getInitials = (name) => {
    if (!name || typeof name !== 'string') return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  // Calculate loading state
  const isLoading = isLoadingExpenses || isLoadingTransactions || isLoadingHouse || isLoadingAdjustments;

  return (
    <ResponsiveLayout>
      <div className="space-y-6 max-w-full dark:text-gray-100">
        {/* Back Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/houses/${id}`)}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to House
        </Button>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-full overflow-hidden">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 break-words">
              House Balance
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1 break-words">
              {house?.name || "Loading..."} - Manage member balances
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                refetchTransactions();
                refetchExpenses();
              }}
              disabled={isLoading}
            >
              {isLoading ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            
            {isAdmin && (
              <Button
                onClick={() => {
                  resetForm();
                  setBalanceAction("add");
                  setIsDialogOpen(true);
                }}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Manage Balance</span>
                <span className="sm:hidden">Manage</span>
              </Button>
            )}
          </div>
        </div>

        {/* Admin Only Warning */}
        {!isAdmin && (
          <Alert variant="warning" className="bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800">
            <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
            <AlertTitle className="text-yellow-800 dark:text-yellow-200">Admin Access Required</AlertTitle>
            <AlertDescription className="text-yellow-700 dark:text-yellow-300">
              Only house administrators can manage member balances.
            </AlertDescription>
          </Alert>
        )}

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-4 w-full"
        >
          <TabsList className="grid grid-cols-3 w-full dark:bg-gray-800">
            <TabsTrigger value="balances" className="flex items-center justify-center dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300">
              <Users className="h-4 w-4 mr-2 hidden sm:block" />
              <span className="hidden sm:inline">Member Balances</span>
              <span className="sm:hidden">Balances</span>
            </TabsTrigger>
            <TabsTrigger value="transactions" className="flex items-center justify-center dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300">
              <ArrowDownUp className="h-4 w-4 mr-2 hidden sm:block" />
              <span className="hidden sm:inline">Transactions</span>
              <span className="sm:hidden">History</span>
            </TabsTrigger>
            <TabsTrigger value="adjustments" className="flex items-center justify-center dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300">
              <DollarSign className="h-4 w-4 mr-2 hidden sm:block" />
              <span className="hidden sm:inline">Adjustments</span>
              <span className="sm:hidden">Adjusts</span>
            </TabsTrigger>
          </TabsList>

          {/* Member Balances Tab */}
          <TabsContent value="balances" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <GlassCard className="p-6 w-full">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Expenses</h3>
                <p className="text-2xl font-bold mt-1">
                  {isLoading
                    ? "Loading..."
                    : <FormatTaka amount={summary?.total_expenses || 0} />}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant="outline" className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800">
                    <Receipt className="h-3 w-3 mr-1" />
                    House Expenses
                  </Badge>
                  {summary?.total_meal_expenses > 0 && (
                    <Badge variant="outline" className="bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800">
                      <Coffee className="h-3 w-3 mr-1" />
                      Meal: <FormatTaka amount={summary?.total_meal_expenses || 0} />
                    </Badge>
                  )}
                  {summary?.total_fixed_expenses > 0 && (
                    <Badge variant="outline" className="bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800">
                      <Receipt className="h-3 w-3 mr-1" />
                      Fixed: <FormatTaka amount={summary?.total_fixed_expenses || 0} />
                    </Badge>
                  )}
                </div>
              </GlassCard>

              <GlassCard className="p-6 w-full">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Contributions</h3>
                <p className="text-2xl font-bold mt-1">
                  {isLoading
                    ? "Loading..."
                    : <FormatTaka amount={summary?.total_contributions || 0} />}
                </p>
                <div className="flex items-center mt-2">
                  <Badge variant="outline" className="bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Member Payments
                  </Badge>
                </div>
              </GlassCard>

              <GlassCard className="p-6 w-full">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Balance Status</h3>
                <p className="text-2xl font-bold mt-1">
                  {isLoading ? (
                    "Loading..."
                  ) : totalFinalBalance >= 0 ? (
                    <span className="text-green-600 dark:text-green-400">Fully Funded</span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400">Underfunded</span>
                  )}
                </p>
                <div className="flex items-center mt-2">
                  <Badge
                    variant="outline"
                    className={
                      totalFinalBalance >= 0
                        ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800"
                        : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800"
                    }
                  >
                    {totalFinalBalance >= 0 ? (
                      <TrendingUp className="h-3 w-3 mr-1" />
                    ) : (
                      <TrendingDown className="h-3 w-3 mr-1" />
                    )}
                    {totalFinalBalance < 0 ? "-" : ""}<FormatTaka amount={Math.abs(totalFinalBalance)} />
                  </Badge>
                </div>
              </GlassCard>
            </div>

            {/* Member Balances */}
            <GlassCard className="w-full">
              <h3 className="text-lg font-semibold mb-4 dark:text-gray-100">Member Balances</h3>
              <div className="overflow-x-auto w-full">
                <Table className="w-full">
                  <TableHeader>
                    <TableRow className="dark:border-gray-800">
                      <TableHead className="w-auto dark:text-gray-300">Member</TableHead>
                      <TableHead className="w-auto text-center hidden lg:table-cell dark:text-gray-300">Fixed Expenses</TableHead>
                      <TableHead className="w-auto text-center hidden lg:table-cell dark:text-gray-300">Meal Expenses</TableHead>
                      <TableHead className="w-auto text-center hidden md:table-cell dark:text-gray-300">Contribution</TableHead>
                      <TableHead className="w-auto text-center hidden md:table-cell dark:text-gray-300">Total Expenses</TableHead>
                      <TableHead className="w-auto text-right dark:text-gray-300">Original Balance</TableHead>
                      <TableHead className="w-auto text-right dark:text-gray-300">Adjusted Balance</TableHead>
                      <TableHead className="w-auto text-right dark:text-gray-300">Final Balance</TableHead>
                      {isAdmin && <TableHead className="w-auto text-right dark:text-gray-300">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      <TableRow>
                        <TableCell colSpan={isAdmin ? 7 : 6} className="text-center py-8">
                          <RefreshCw className="h-8 w-8 animate-spin text-gray-400 mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : !summary?.member_balances || !Array.isArray(summary?.member_balances) || summary?.member_balances.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={isAdmin ? 7 : 6} className="text-center py-8">
                          <Users className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
                            No Member Balances
                          </h3>
                          <p className="text-gray-500 dark:text-gray-400">
                            Add members to see balances
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      summary?.member_balances?.map((member) => {
                        // Find the combined balance data for this member
                        const combinedBalance = combinedBalances.find(b => b.user_id === member.user_id) || {
                          adjusted_balance: 0
                        };
                        
                        // Calculate original balance as expenses - contributions
                        const originalBalance = (member.expenses || 0) - (member.contributions || 0);
                        // Calculate final balance as original balance + adjusted balance
                        const finalBalance = originalBalance + (combinedBalance.adjusted_balance || 0);
                        
                        return (
                          <TableRow key={member.user_id} className="dark:border-gray-800 dark:hover:bg-gray-800/50">
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarFallback>
                                    {getInitials(member.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="max-w-[150px] sm:max-w-full overflow-hidden">
                                  <p className="font-medium truncate">{member.name}</p>
                                  <div className="md:hidden flex flex-wrap gap-2 mt-1">
                                    <Badge variant="outline" className="text-xs bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700">
                                      <TrendingDown className="h-3 w-3 mr-1" />
                                      <FormatTaka amount={member.expenses || 0} />
                                    </Badge>
                                    <Badge variant="outline" className="text-xs bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700">
                                      <TrendingUp className="h-3 w-3 mr-1" />
                                      <FormatTaka amount={member.contributions || 0} />
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="text-center hidden lg:table-cell">
                              <FormatTaka amount={member.fixed_expenses || 0} />
                            </TableCell>
                            <TableCell className="text-center hidden lg:table-cell">
                              <FormatTaka amount={member.meal_expenses || 0} />
                            </TableCell>
                            <TableCell className="text-center hidden md:table-cell">
                              <FormatTaka amount={member.expenses || 0} />
                            </TableCell>
                            <TableCell className="text-center hidden md:table-cell">
                              <FormatTaka amount={member.contributions || 0} />
                            </TableCell>
                            <TableCell
                              className={`text-right font-medium ${
                                parseFloat(originalBalance) < 0
                                  ? "text-red-600 dark:text-red-400"
                                  : parseFloat(originalBalance) > 0
                                  ? "text-green-600 dark:text-green-400"
                                  : ""
                              }`}
                            >
                              {parseFloat(originalBalance) < 0 ? "-" : ""}<FormatTaka amount={Math.abs(originalBalance)} />
                            </TableCell>
                            <TableCell
                              className={`text-right font-medium ${
                                parseFloat(combinedBalance.adjusted_balance) < 0
                                  ? "text-red-600 dark:text-red-400"
                                  : parseFloat(combinedBalance.adjusted_balance) > 0
                                  ? "text-green-600 dark:text-green-400"
                                  : ""
                              }`}
                            >
                              {parseFloat(combinedBalance.adjusted_balance || 0) < 0 ? "-" : ""}<FormatTaka amount={Math.abs(combinedBalance.adjusted_balance || 0)} />
                            </TableCell>
                            <TableCell
                              className={`text-right font-medium ${
                                parseFloat(finalBalance) < 0
                                  ? "text-red-600 dark:text-red-400"
                                  : parseFloat(finalBalance) > 0
                                  ? "text-green-600 dark:text-green-400"
                                  : ""
                              }`}
                            >
                              {parseFloat(finalBalance) < 0 ? "-" : ""}<FormatTaka amount={Math.abs(finalBalance)} />
                            </TableCell>
                            {isAdmin && (
                              <TableCell className="text-right">
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      resetForm();
                                      setBalanceAction("add");
                                      setFormData({
                                        ...formData,
                                        user_id: member.user_id,
                                        amount: "",
                                        description: "Add balance",
                                      });
                                      setIsDialogOpen(true);
                                    }}
                                    className="text-green-600"
                                  >
                                    <TrendingUp className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      resetForm();
                                      setBalanceAction("reduce");
                                      setFormData({
                                        ...formData,
                                        user_id: member.user_id,
                                        amount: "",
                                        description: "Reduce balance",
                                      });
                                      setIsDialogOpen(true);
                                    }}
                                    className="text-red-600"
                                  >
                                    <TrendingDown className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      resetForm();
                                      setBalanceAction("transfer");
                                      setFormData({
                                        ...formData,
                                        user_id: member.user_id,
                                        to_user_id: "",
                                        amount: "",
                                        description: "Transfer balance",
                                      });
                                      setIsDialogOpen(true);
                                    }}
                                    className="text-blue-600"
                                  >
                                    <ArrowDownUp className="h-4 w-4" />
                                  </Button>
                                </div>
                              </TableCell>
                            )}
                          </TableRow>
                        );
                      })
                    )}
                    {!isLoading && summary?.member_balances && Array.isArray(summary?.member_balances) && summary?.member_balances.length > 0 && (
                      <TableRow className="dark:border-gray-800 bg-gray-50 dark:bg-gray-800/70 font-medium">
                        <TableCell>Total</TableCell>
                        <TableCell className="text-center hidden lg:table-cell">
                          <FormatTaka amount={summary?.member_balances.reduce((sum, member) => sum + (member.fixed_expenses || 0), 0)} />
                        </TableCell>
                        <TableCell className="text-center hidden lg:table-cell">
                          <FormatTaka amount={summary?.member_balances.reduce((sum, member) => sum + (member.meal_expenses || 0), 0)} />
                        </TableCell>
                        <TableCell className="text-center hidden md:table-cell">
                          <FormatTaka amount={summary?.total_expenses || 0} />
                        </TableCell>
                        <TableCell className="text-center hidden md:table-cell">
                          <FormatTaka amount={summary?.total_contributions || 0} />
                        </TableCell>
                        <TableCell className="text-right">
                          {(() => {
                            const totalOriginalBalance = summary?.member_balances.reduce((sum, member) => {
                              const originalBalance = (member.expenses || 0) - (member.contributions || 0);
                              return sum + originalBalance;
                            }, 0);
                            return (
                              <>{parseFloat(totalOriginalBalance) < 0 ? "-" : ""}<FormatTaka amount={Math.abs(totalOriginalBalance)} /></>
                            );
                          })()}
                        </TableCell>
                        <TableCell className="text-right">
                          {(() => {
                            const totalAdjustedBalance = combinedBalances.reduce((sum, balance) => sum + (balance.adjusted_balance || 0), 0);
                            return (
                              <>{parseFloat(totalAdjustedBalance) < 0 ? "-" : ""}<FormatTaka amount={Math.abs(totalAdjustedBalance)} /></>
                            );
                          })()}
                        </TableCell>
                        <TableCell className={`text-right font-bold ${totalFinalBalance >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                          {totalFinalBalance < 0 ? "-" : ""}<FormatTaka amount={Math.abs(totalFinalBalance)} />
                        </TableCell>
                        {isAdmin && <TableCell></TableCell>}
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </GlassCard>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions" className="space-y-6">
            <GlassCard className="w-full">
              <h3 className="text-lg font-semibold mb-4 dark:text-gray-100">Transaction History</h3>
              <div className="overflow-x-auto w-full">
                <Table className="w-full">
                  <TableHeader>
                    <TableRow className="dark:border-gray-800">
                      <TableHead className="dark:text-gray-300">Type</TableHead>
                      <TableHead className="dark:text-gray-300">Description</TableHead>
                      <TableHead className="dark:text-gray-300">Member</TableHead>
                      <TableHead className="text-right dark:text-gray-300">Amount</TableHead>
                      <TableHead className="text-right dark:text-gray-300">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingTransactions ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                          <RefreshCw className="h-8 w-8 animate-spin text-gray-400 mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : !transactions || transactions.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                          <ArrowDownUp className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
                            No Transactions
                          </h3>
                          <p className="text-gray-500 dark:text-gray-400">
                            Add transactions to see history
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      transactions.map((transaction) => {
                        // Find member names for display
                        let memberName = "";
                        if (transaction.type === "transfer") {
                          const fromMember = house?.members?.find(m => m.user_id === transaction.from_user_id);
                          const toMember = house?.members?.find(m => m.user_id === transaction.to_user_id);
                          memberName = `${fromMember?.name || "Unknown"} → ${toMember?.name || "Unknown"}`;
                        } else {
                          const member = house?.members?.find(m => m.user_id === transaction.user_id);
                          memberName = member?.name || "Unknown";
                        }
                        
                        return (
                          <TableRow key={transaction.id} className="dark:border-gray-800 dark:hover:bg-gray-800/50">
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={getTransactionBadgeClass(transaction.type)}
                              >
                                {getTransactionTypeIcon(transaction.type)}
                                {transaction.type?.charAt(0).toUpperCase() + transaction.type?.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate dark:text-gray-200">
                              {transaction.description}
                            </TableCell>
                            <TableCell className="dark:text-gray-200">{memberName}</TableCell>
                            <TableCell className="text-right font-medium dark:text-gray-200">
                              <FormatTaka amount={transaction.amount} />
                            </TableCell>
                            <TableCell className="text-right text-gray-500 dark:text-gray-400">
                              {format(new Date(transaction.created_at), "MMM d, yyyy")}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </GlassCard>
          </TabsContent>

          {/* Adjustments Tab */}
          <TabsContent value="adjustments" className="space-y-6">
            <GlassCard className="w-full">
              <h3 className="text-lg font-semibold mb-4 dark:text-gray-100">Balance Adjustment History</h3>
              <div className="overflow-x-auto w-full">
                <Table className="w-full">
                  <TableHeader>
                    <TableRow className="dark:border-gray-800">
                      <TableHead className="dark:text-gray-300">Type</TableHead>
                      <TableHead className="dark:text-gray-300">Member</TableHead>
                      <TableHead className="dark:text-gray-300">Description</TableHead>
                      <TableHead className="text-right dark:text-gray-300">Amount</TableHead>
                      <TableHead className="text-right dark:text-gray-300">Adjusted By</TableHead>
                      <TableHead className="text-right dark:text-gray-300">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoadingAdjustments ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <RefreshCw className="h-8 w-8 animate-spin text-gray-400 mx-auto" />
                        </TableCell>
                      </TableRow>
                    ) : !adjustments || adjustments.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          <DollarSign className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                          <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
                            No Balance Adjustments
                          </h3>
                          <p className="text-gray-500 dark:text-gray-400">
                            No balance adjustments have been made yet
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      adjustments.map((adjustment) => {
                        // Get adjustment type badge class
                        let badgeClass = "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700";
                        let typeIcon = <DollarSign className="h-4 w-4 mr-1" />;
                        let typeLabel = "Adjustment";
                        
                        switch (adjustment.adjustment_type) {
                          case "add":
                            badgeClass = "bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800";
                            typeIcon = <TrendingUp className="h-4 w-4 mr-1 text-green-500" />;
                            typeLabel = "Add";
                            break;
                          case "reduce":
                            badgeClass = "bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800";
                            typeIcon = <TrendingDown className="h-4 w-4 mr-1 text-red-500" />;
                            typeLabel = "Reduce";
                            break;
                          case "transfer_in":
                            badgeClass = "bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800";
                            typeIcon = <ArrowDownUp className="h-4 w-4 mr-1 text-blue-500" />;
                            typeLabel = "Transfer In";
                            break;
                          case "transfer_out":
                            badgeClass = "bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200 border-orange-200 dark:border-orange-800";
                            typeIcon = <ArrowDownUp className="h-4 w-4 mr-1 text-orange-500" />;
                            typeLabel = "Transfer Out";
                            break;
                        }
                        
                        return (
                          <TableRow key={adjustment.id} className="dark:border-gray-800 dark:hover:bg-gray-800/50">
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={badgeClass}
                              >
                                {typeIcon}
                                {typeLabel}
                              </Badge>
                            </TableCell>
                            <TableCell className="dark:text-gray-200">
                              <div className="flex items-center space-x-2">
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback>
                                    {getInitials(adjustment.user?.name || "Unknown")}
                                  </AvatarFallback>
                                </Avatar>
                                <span>{adjustment.user?.name || "Unknown"}</span>
                              </div>
                            </TableCell>
                            <TableCell className="max-w-[200px] truncate dark:text-gray-200">
                              {adjustment.description}
                            </TableCell>
                            <TableCell className="text-right font-medium dark:text-gray-200">
                              <FormatTaka amount={adjustment.amount} />
                            </TableCell>
                            <TableCell className="dark:text-gray-200">
                              <div className="flex items-center justify-end space-x-2">
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback>
                                    {getInitials(adjustment.admin?.name || "Unknown")}
                                  </AvatarFallback>
                                </Avatar>
                                <span>{adjustment.admin?.name || "Unknown"}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-right text-gray-500 dark:text-gray-400">
                              {format(new Date(adjustment.created_at), "MMM d, yyyy")}
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </GlassCard>
          </TabsContent>
        </Tabs>

        {/* Balance Management Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {balanceAction === "add" && "Add Balance"}
                {balanceAction === "reduce" && "Reduce Balance"}
                {balanceAction === "transfer" && "Transfer Balance"}
              </DialogTitle>
              <DialogDescription>
                {balanceAction === "add" && "Add money to a member's balance"}
                {balanceAction === "reduce" && "Reduce money from a member's balance"}
                {balanceAction === "transfer" && "Transfer money between members"}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Action Tabs */}
              <Tabs
                value={balanceAction}
                onValueChange={setBalanceAction}
                className="w-full"
              >
                <TabsList className="grid grid-cols-3 w-full dark:bg-gray-800">
                  <TabsTrigger value="add" className="dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300">
                    <TrendingUp className="h-4 w-4 mr-2 text-green-500" />
                    Add
                  </TabsTrigger>
                  <TabsTrigger value="reduce" className="dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300">
                    <TrendingDown className="h-4 w-4 mr-2 text-red-500" />
                    Reduce
                  </TabsTrigger>
                  <TabsTrigger value="transfer" className="dark:data-[state=active]:bg-gray-700 dark:data-[state=active]:text-white dark:text-gray-300">
                    <ArrowDownUp className="h-4 w-4 mr-2 text-blue-500" />
                    Transfer
                  </TabsTrigger>
                </TabsList>

                {/* Form Fields */}
                <div className="space-y-4 mt-4">
                  {/* Member Selection */}
                  <div className="space-y-2">
                    <Label htmlFor="user_id">
                      {balanceAction === "transfer" ? "From Member" : "Member"}
                    </Label>
                    <Select
                      value={formData.user_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, user_id: value })
                      }
                    >
                      <SelectTrigger
                        className={errors.user_id ? "border-red-500" : ""}
                      >
                        <SelectValue placeholder="Select a member" />
                      </SelectTrigger>
                      <SelectContent>
                        {house?.members?.map((member) => (
                          <SelectItem key={member.user_id} value={member.user_id}>
                            {member.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.user_id && (
                      <p className="text-sm text-red-500">{errors.user_id}</p>
                    )}
                  </div>

                  {/* To Member Selection (for Transfer) */}
                  {balanceAction === "transfer" && (
                    <div className="space-y-2">
                      <Label htmlFor="to_user_id">To Member</Label>
                      <Select
                        value={formData.to_user_id}
                        onValueChange={(value) =>
                          setFormData({ ...formData, to_user_id: value })
                        }
                      >
                        <SelectTrigger
                          className={errors.to_user_id ? "border-red-500" : ""}
                        >
                          <SelectValue placeholder="Select a member" />
                        </SelectTrigger>
                        <SelectContent>
                          {house?.members?.map((member) => (
                            <SelectItem key={member.user_id} value={member.user_id}>
                              {member.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.to_user_id && (
                        <p className="text-sm text-red-500">{errors.to_user_id}</p>
                      )}
                    </div>
                  )}

                  {/* Amount */}
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount</Label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                      <Input
                        id="amount"
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={formData.amount}
                        onChange={(e) =>
                          setFormData({ ...formData, amount: e.target.value })
                        }
                        className={`pl-10 ${
                          errors.amount ? "border-red-500" : ""
                        }`}
                      />
                    </div>
                    {errors.amount && (
                      <p className="text-sm text-red-500">{errors.amount}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Description (Optional)</Label>
                    <Input
                      id="description"
                      placeholder="Enter description"
                      value={formData.description}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          description: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </Tabs>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {balanceAction === "add" && "Add Balance"}
                {balanceAction === "reduce" && "Reduce Balance"}
                {balanceAction === "transfer" && "Transfer Balance"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ResponsiveLayout>
  );
};

export default HouseBalance; 