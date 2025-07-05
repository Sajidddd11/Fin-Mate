import React, { useState, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import {
  ArrowLeft,
  Plus,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Filter,
  Calendar,
  DollarSign,
  Tag,
  Utensils,
  Coffee,
  ShoppingCart,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useNavigate, useParams } from "react-router-dom";
import { useHouseExpenses, useHouseDetails } from "@/hooks/useApi";
import { format, parseISO } from "date-fns";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import FormatTaka from "@/components/ui/FormatTaka";

const EXPENSE_CATEGORIES = [
  { value: "grocery", label: "Grocery", icon: ShoppingCart },
  { value: "meal", label: "Meal", icon: Utensils },
  { value: "utility", label: "Utility", icon: DollarSign },
  { value: "other", label: "Other", icon: Tag },
];

const HouseExpenses = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [formData, setFormData] = useState({
    amount: "",
    description: "",
    expense_date: format(new Date(), "yyyy-MM-dd"),
    is_meal: false,
    category: "",
  });
  const [errors, setErrors] = useState({});

  // Use the hooks
  const { house } = useHouseDetails(id);
  const { expenses, summary, isLoading, createExpense, updateExpense, deleteExpense, refetch } = useHouseExpenses(id);

  // Reset form data
  const resetForm = () => {
    setFormData({
      amount: "",
      description: "",
      expense_date: format(new Date(), "yyyy-MM-dd"),
      is_meal: false,
      category: "",
    });
    setErrors({});
  };

  // Validate form
  const validateForm = () => {
    const newErrors = {};
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = "Amount is required and must be greater than 0";
    }
    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }
    if (!formData.expense_date) {
      newErrors.expense_date = "Date is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle add expense
  const handleAddExpense = () => {
    if (!validateForm()) return;

    const expenseData = {
      amount: parseFloat(formData.amount),
      description: formData.description,
      expense_date: formData.expense_date,
      is_meal: formData.is_meal,
      category: formData.category || "other",
    };

    createExpense(expenseData, {
      onSuccess: () => {
        setIsAddDialogOpen(false);
        resetForm();
        toast({
          title: "Expense Added! 💸",
          description: "Your expense has been successfully added.",
        });
        refetch();
      },
    });
  };

  // Handle edit expense
  const handleEditExpense = () => {
    if (!validateForm() || !selectedExpense) return;

    const expenseData = {
      amount: parseFloat(formData.amount),
      description: formData.description,
      expense_date: formData.expense_date,
      is_meal: formData.is_meal,
      category: formData.category || "other",
    };

    updateExpense(
      { expenseId: selectedExpense.id, data: expenseData },
      {
        onSuccess: () => {
          setIsEditDialogOpen(false);
          setSelectedExpense(null);
          resetForm();
          toast({
            title: "Expense Updated! ✅",
            description: "Your expense has been successfully updated.",
          });
          refetch();
        },
      }
    );
  };

  // Handle delete expense
  const handleDeleteExpense = () => {
    if (!selectedExpense) return;

    deleteExpense(selectedExpense.id, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        setSelectedExpense(null);
        toast({
          title: "Expense Deleted",
          description: "Your expense has been successfully deleted.",
        });
        refetch();
      },
    });
  };

  // Open edit dialog
  const openEditDialog = (expense) => {
    setSelectedExpense(expense);
    setFormData({
      amount: expense.amount.toString(),
      description: expense.description,
      expense_date: expense.expense_date,
      is_meal: expense.is_meal,
      category: expense.category || "other",
    });
    setIsEditDialogOpen(true);
  };

  // Open delete dialog
  const openDeleteDialog = (expense) => {
    setSelectedExpense(expense);
    setIsDeleteDialogOpen(true);
  };

  // Get category icon
  const getCategoryIcon = (category) => {
    const foundCategory = EXPENSE_CATEGORIES.find((c) => c.value === category);
    const Icon = foundCategory ? foundCategory.icon : Tag;
    return <Icon className="h-4 w-4" />;
  };

  // Get member name by user ID
  const getMemberName = (userId) => {
    if (!house || !house.members) return "Unknown";
    const member = house.members.find((m) => m.user_id === userId);
    return member ? member.name : "Unknown";
  };

  // Filter expenses
  const filteredExpenses = expenses.filter((expense) => {
    const matchesSearch =
      expense.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      expense.category?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === "all" || !categoryFilter
      ? true
      : expense.category === categoryFilter;
    
    return matchesSearch && matchesCategory;
  });

  return (
    <ResponsiveLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">
              House Expenses
            </h1>
            <p className="text-gray-600 mt-1">
              {house?.name || "Loading..."} - Track and manage shared expenses
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
            >
              {isLoading ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>
            <Button
              onClick={() => {
                resetForm();
                setIsAddDialogOpen(true);
              }}
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Expense
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <GlassCard className="p-6">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Expenses</h3>
            <p className="text-2xl font-bold mt-1 dark:text-gray-100">
              {isLoading
                ? "Loading..."
                : <FormatTaka amount={expenses.reduce((total, expense) => total + parseFloat(expense.amount || 0), 0)} />}
            </p>
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Meal Expenses</h3>
            <p className="text-2xl font-bold mt-1 dark:text-gray-100">
              {isLoading
                ? "Loading..."
                : <FormatTaka amount={expenses.filter((e) => e.is_meal).reduce((total, expense) => total + parseFloat(expense.amount || 0), 0)} />}
            </p>
          </GlassCard>

          <GlassCard className="p-6">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Non-Meal Expenses
            </h3>
            <p className="text-2xl font-bold mt-1 dark:text-gray-100">
              {isLoading
                ? "Loading..."
                : <FormatTaka amount={expenses.filter((e) => !e.is_meal).reduce((total, expense) => total + parseFloat(expense.amount || 0), 0)} />}
            </p>
          </GlassCard>
        </div>

        {/* Search and Filter */}
        <GlassCard variant="premium" >
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400 dark:text-gray-500" />
              <Input
                placeholder="Search expenses by description or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 dark:text-gray-100 dark:border-gray-700"
              />
            </div>
            <div className="w-full sm:w-64">
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="dark:text-gray-100 dark:border-gray-700">
                  <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent className="dark:text-gray-100 dark:border-gray-700">
                  <SelectItem value="all">All Categories</SelectItem>
                  {EXPENSE_CATEGORIES.map((category) => (
                    <SelectItem key={category.value} value={category.value} className="dark:hover:bg-zinc-800">
                      <div className="flex items-center">
                        {React.createElement(category.icon, {
                          className: "h-4 w-4 mr-2",
                        })}
                        {category.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </GlassCard>

        {/* Expenses Table */}
        <GlassCard className="w-full overflow-hidden dark:border-gray-800">
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <RefreshCw className="h-8 w-8 animate-spin text-gray-400 dark:text-gray-500" />
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="text-center p-12 dark:text-gray-400">
              <ShoppingCart className="h-16 w-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-100 mb-2">
                No Expenses Found
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-6">
                {searchTerm || categoryFilter
                  ? "Try adjusting your search or filters"
                  : "Add your first expense to get started"}
              </p>
              <Button
                onClick={() => {
                  resetForm();
                  setIsAddDialogOpen(true);
                }}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Expense
              </Button>
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <Table className="w-full dark:text-gray-100">
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap w-auto dark:text-gray-400">Date</TableHead>
                    <TableHead className="whitespace-nowrap w-auto">Description</TableHead>
                    <TableHead className="whitespace-nowrap hidden md:table-cell w-auto">Category</TableHead>
                    <TableHead className="whitespace-nowrap hidden md:table-cell w-auto">Type</TableHead>
                    <TableHead className="whitespace-nowrap hidden md:table-cell w-auto">Created By</TableHead>
                    <TableHead className="whitespace-nowrap text-right w-auto">Amount</TableHead>
                    <TableHead className="whitespace-nowrap text-right w-auto">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredExpenses.map((expense) => (
                    <TableRow key={expense.id}>
                      <TableCell className="whitespace-nowrap dark:text-gray-300">
                        {format(parseISO(expense.expense_date), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <div>
                          {expense.description}
                          <div className="md:hidden flex flex-wrap gap-2 mt-1">
                            <Badge
                              variant="outline"
                              className="flex items-center gap-1"
                            >
                              {getCategoryIcon(expense.category)}
                              {expense.category
                                ? expense.category.charAt(0).toUpperCase() +
                                  expense.category.slice(1)
                                : "Other"}
                            </Badge>
                            {expense.is_meal ? (
                              <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                                <Utensils className="h-3 w-3 mr-1" />
                                Meal
                              </Badge>
                            ) : (
                              <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                                <DollarSign className="h-3 w-3 mr-1" />
                                Regular
                              </Badge>
                            )}
                            <Badge variant="outline" className="md:hidden">
                              By: {getMemberName(expense.created_by)}
                            </Badge>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <Badge
                          variant="outline"
                          className="flex items-center gap-1"
                        >
                          {getCategoryIcon(expense.category)}
                          {expense.category
                            ? expense.category.charAt(0).toUpperCase() +
                              expense.category.slice(1)
                            : "Other"}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {expense.is_meal ? (
                          <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                            <Utensils className="h-3 w-3 mr-1" />
                            Meal
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-100 text-blue-800 border-blue-200">
                            <DollarSign className="h-3 w-3 mr-1" />
                            Regular
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {getMemberName(expense.created_by)}
                      </TableCell>
                      <TableCell className="text-right font-medium dark:text-gray-100">
                        <FormatTaka amount={expense.amount} />
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => openEditDialog(expense)}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => openDeleteDialog(expense)}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </GlassCard>

        {/* Member Balances */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold dark:text-gray-100">Member Balances</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {isLoading
              ? Array(3)
                  .fill(0)
                  .map((_, i) => (
                    <GlassCard key={i} className="p-6">
                      <div className="animate-pulse flex space-x-4">
                        <div className="rounded-full bg-gray-200 dark:bg-zinc-800 h-12 w-12"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-gray-200 dark:bg-zinc-800 rounded"></div>
                          <div className="h-6 bg-gray-200 dark:bg-zinc-800 rounded w-3/4"></div>
                        </div>
                      </div>
                    </GlassCard>
                  ))
              : summary.member_balances.map((member) => (
                  <GlassCard key={member.user_id} className="p-6">
                    <div className="flex items-center space-x-4">
                      <Avatar>
                        <AvatarFallback className="dark:bg-zinc-800 dark:text-gray-300">
                          {member.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-medium dark:text-gray-100">{member.name}</h3>
                        <div className="flex items-center mt-1">
                          <span
                            className={`text-lg font-semibold ${
                              parseFloat(member.balance) < 0
                                ? "text-red-600"
                                : "text-green-600"
                            }`}
                          >
                            <FormatTaka amount={member.balance} />
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">
                            {parseFloat(member.balance) < 0
                              ? "Owes"
                              : "To Receive"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                ))}
          </div>
        </div>

        {/* Add Expense Dialog */}
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Expense</DialogTitle>
              <DialogDescription>
                Add a new expense to your house
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount *</Label>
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
                    className={`pl-10 ${errors.amount ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.amount && (
                  <p className="text-sm text-red-500">{errors.amount}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Input
                  id="description"
                  placeholder="Enter expense description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className={errors.description ? "border-red-500" : ""}
                />
                {errors.description && (
                  <p className="text-sm text-red-500">{errors.description}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="expense_date">Date *</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <Input
                    id="expense_date"
                    type="date"
                    value={formData.expense_date}
                    onChange={(e) =>
                      setFormData({ ...formData, expense_date: e.target.value })
                    }
                    className={`pl-10 ${
                      errors.expense_date ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {errors.expense_date && (
                  <p className="text-sm text-red-500">{errors.expense_date}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        <div className="flex items-center">
                          {React.createElement(category.icon, {
                            className: "h-4 w-4 mr-2",
                          })}
                          {category.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_meal"
                  checked={formData.is_meal}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_meal: checked })
                  }
                />
                <Label htmlFor="is_meal">This is a meal expense</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddDialogOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddExpense}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Expense
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Expense Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Expense</DialogTitle>
              <DialogDescription>Update expense details</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit_amount">Amount *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <Input
                    id="edit_amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) =>
                      setFormData({ ...formData, amount: e.target.value })
                    }
                    className={`pl-10 ${errors.amount ? "border-red-500" : ""}`}
                  />
                </div>
                {errors.amount && (
                  <p className="text-sm text-red-500">{errors.amount}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_description">Description *</Label>
                <Input
                  id="edit_description"
                  placeholder="Enter expense description"
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className={errors.description ? "border-red-500" : ""}
                />
                {errors.description && (
                  <p className="text-sm text-red-500">{errors.description}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_expense_date">Date *</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-500" />
                  <Input
                    id="edit_expense_date"
                    type="date"
                    value={formData.expense_date}
                    onChange={(e) =>
                      setFormData({ ...formData, expense_date: e.target.value })
                    }
                    className={`pl-10 ${
                      errors.expense_date ? "border-red-500" : ""
                    }`}
                  />
                </div>
                {errors.expense_date && (
                  <p className="text-sm text-red-500">{errors.expense_date}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_category">Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(value) =>
                    setFormData({ ...formData, category: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <SelectItem key={category.value} value={category.value}>
                        <div className="flex items-center">
                          {React.createElement(category.icon, {
                            className: "h-4 w-4 mr-2",
                          })}
                          {category.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="edit_is_meal"
                  checked={formData.is_meal}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_meal: checked })
                  }
                />
                <Label htmlFor="edit_is_meal">This is a meal expense</Label>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false);
                  setSelectedExpense(null);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditExpense}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Edit className="h-4 w-4 mr-2" />
                Update Expense
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Expense Dialog */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Deletion</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this expense? This action cannot
                be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                onClick={() => {
                  setIsDeleteDialogOpen(false);
                  setSelectedExpense(null);
                }}
              >
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 hover:bg-red-700"
                onClick={handleDeleteExpense}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </ResponsiveLayout>
  );
};

export default HouseExpenses; 