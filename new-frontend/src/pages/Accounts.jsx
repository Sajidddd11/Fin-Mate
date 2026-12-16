import React, { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Filter,
  RefreshCw,
  Edit,
  Trash2,
  Copy,
  CreditCard,
  Building2,
  Wallet,
  PiggyBank,
  Eye,
  EyeOff,
  Check,
  AlertTriangle,
  X,
  ChevronDown,
  SortAsc,
  SortDesc,
  MessageSquare,
  Bluetooth,
} from "lucide-react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { Separator } from "@/components/ui/separator";
import { cn, formatCurrency } from "@/lib/utils";
import { useAccounts, useBankSync, useSubscription } from "@/hooks/useApi";
import { useToast } from "@/hooks/use-toast";
import { BankSyncModal } from "@/components/modals/BankSyncModal";
import { BluetoothWalletModal } from "@/components/modals/BluetoothWalletModal";
import { SubscriptionModal } from "@/components/subscription/SubscriptionModal";
import FormatTaka from "@/components/ui/FormatTaka";

const accountTypes = [
  { value: "checking", label: "Checking", icon: Building2 },
  { value: "savings", label: "Savings", icon: PiggyBank },
  { value: "credit", label: "Credit Card", icon: CreditCard },
  { value: "investment", label: "Investment", icon: Wallet },
  { value: "cash", label: "Cash", icon: Wallet },
];

export const bankOptions = [
  { value: 'brac', label: 'BRAC Bank' },
  { value: 'bKash', label: 'Bkash' },
];

const Accounts = () => {
  const { accounts, isLoading, createAccount, updateAccount, deleteAccount, refetch } = useAccounts();
  const { toast } = useToast();
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    type: "",
    initialBalance: "",
    currentBalance: "",
    isBankAccount: false,
    bankName: "",
    accountNumber: "",
    cardNumber: "",
  });
  const [errors, setErrors] = useState({});
  const [showApiKey, setShowApiKey] = useState(false);
  const { regenerateApiKey, syncTransactions, isRegenerating, isSyncing } = useBankSync();
  const { isSubscribed } = useSubscription();
  const [isBankSyncModalOpen, setIsBankSyncModalOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);
  const [subscriptionTriggerFeature, setSubscriptionTriggerFeature] = useState("");

  // Filter and search logic
  useEffect(() => {
    if (!accounts) return;
    
    let filtered = [...accounts];

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (account) =>
          account.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          account.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
          (account.bankName &&
            account.bankName.toLowerCase().includes(searchTerm.toLowerCase())),
      );
    }

    // Apply type filter
    if (filterType !== "all") {
      filtered = filtered.filter((account) => account.type === filterType);
    }

    setFilteredAccounts(filtered);
  }, [accounts, searchTerm, filterType]);

  // Sorting logic
  const handleSort = (key) => {
    let direction = "asc";
    if (sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });

    const sorted = [...filteredAccounts].sort((a, b) => {
      if (key === "balance") {
        return direction === "asc" ? a[key] - b[key] : b[key] - a[key];
      }
      if (a[key] < b[key]) return direction === "asc" ? -1 : 1;
      if (a[key] > b[key]) return direction === "asc" ? 1 : -1;
      return 0;
    });

    setFilteredAccounts(sorted);
  };

  // Form handling
  const resetForm = () => {
    setFormData({
      name: "",
      type: "",
      initialBalance: "",
      currentBalance: "",
      isBankAccount: false,
      bankName: "",
      accountNumber: "",
      cardNumber: "",
    });
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Account name is required";
    }
    if (!formData.type) {
      newErrors.type = "Account type is required";
    }
    if (!formData.initialBalance || parseFloat(formData.initialBalance) < 0) {
      newErrors.initialBalance = "Valid initial balance is required";
    }
    if (formData.isBankAccount) {
      if (!formData.bankName.trim()) {
        newErrors.bankName = "Bank name is required for synced accounts";
      }
      if (!formData.accountNumber.trim()) {
        newErrors.accountNumber =
          "Account number is required for synced accounts";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleAddAccount = () => {
    if (!validateForm()) return;

    // Create the data object to match the expected format in the API
    const accountData = {
      name: formData.name,
      type: formData.type,
      initialBalance: parseFloat(formData.initialBalance || 0),
      isBankAccount: formData.isBankAccount,
      bankName: formData.bankName || null,
      accountNumber: formData.accountNumber || null,
      cardNumber: formData.cardNumber || null
    };

    createAccount(accountData, {
      onSuccess: () => {
        setIsAddDialogOpen(false);
        resetForm();
        refetch();
      }
    });
  };

  const handleEditAccount = () => {
    if (!validateForm()) return;

    // Create the data object to match the expected format in the API
    const accountData = {
      name: formData.name,
      type: formData.type,
      balance: parseFloat(formData.currentBalance || 0),
      isBankAccount: formData.isBankAccount,
      bankName: formData.bankName || null,
      accountNumber: formData.accountNumber || null,
      cardNumber: formData.cardNumber || null
    };

    updateAccount({ 
      id: selectedAccount.id, 
      data: accountData 
    }, {
      onSuccess: () => {
        setIsEditDialogOpen(false);
        setSelectedAccount(null);
        resetForm();
        refetch();
      }
    });
  };

  const handleDeleteAccount = () => {
    deleteAccount(selectedAccount.id, {
      onSuccess: () => {
        setIsDeleteDialogOpen(false);
        setSelectedAccount(null);
        refetch();
      }
    });
  };

  const openSubscriptionPrompt = (featureName) => {
    setSubscriptionTriggerFeature(featureName);
    setIsSubscriptionModalOpen(true);
  };

  const handleCopyApiKey = (apiKey) => {
    if (!isSubscribed) {
      openSubscriptionPrompt("Bank Synchronization");
      return;
    }
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;
    navigator.clipboard.writeText(`${apiBaseUrl}/bank-sync/process/${apiKey}`);
    toast({
      title: "API Endpoint Copied! 🔑",
      description: "The complete API endpoint has been copied to your clipboard.",
    });
  };

  const handleRegenerateApiKey = (accountId) => {
    if (!isSubscribed) {
      openSubscriptionPrompt("Bank Synchronization");
      return;
    }
    if (window.confirm("Are you sure you want to regenerate the API key? This will invalidate the previous key.")) {
      regenerateApiKey(accountId, {
        onSuccess: () => {
          toast({
            title: "API Key Regenerated! 🔑",
            description: "Your bank account API key has been updated.",
          });
          refetch();
        }
      });
    }
  };

  const handleSyncTransactions = (accountId) => {
    if (!isSubscribed) {
      openSubscriptionPrompt("Bank Synchronization");
      return;
    }
    syncTransactions(accountId, {
      onSuccess: () => {
        toast({
          title: "Account Synced! 🔄",
          description: "Your bank transactions have been successfully synced.",
        });
        refetch();
      }
    });
  };

  const handleConnectWallet = (account) => {
    if (!isSubscribed) {
      openSubscriptionPrompt("Physical Bluetooth Wallet");
      return;
    }
    setSelectedAccount(account);
    setIsWalletModalOpen(true);
  };

  const openEditDialog = (account) => {
    setSelectedAccount(account);
    setFormData({
      name: account.name,
      type: account.type,
      initialBalance: account.initialBalance.toString(),
      currentBalance: account.balance.toString(),
      isBankAccount: account.isBankAccount || false,
      bankName: account.bankName || "",
      accountNumber: account.accountNumber || "",
      cardNumber: account.cardNumber || "",
    });
    setIsEditDialogOpen(true);
  };

  const openDeleteDialog = (account) => {
    setSelectedAccount(account);
    setIsDeleteDialogOpen(true);
  };

  const getAccountIcon = (type) => {
    const accountType = accountTypes.find((t) => t.value === type);
    return accountType ? accountType.icon : Building2;
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key)
      return <ChevronDown className="h-4 w-4 opacity-50" />;
    return sortConfig.direction === "asc" ? (
      <SortAsc className="h-4 w-4" />
    ) : (
      <SortDesc className="h-4 w-4" />
    );
  };

  return (
    <ResponsiveLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">
              Account Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Manage your financial accounts and bank connections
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
              onClick={() => setIsAddDialogOpen(true)}
              className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Account
            </Button>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <GlassCard
          variant="premium"
          className="shadow-none hover:shadow-none hover:scale-[1.00] border border-gray-400 dark:border-gray-800 hover:border-blue-300 dark:hover:border-sky-800 transition-all"
        >
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search accounts by name, type, or bank..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-40">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  {accountTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </GlassCard>

        {/* Accounts Table/Cards */}
        <GlassCard variant="premium" className="shadow-none hover:shadow-none hover:scale-[1.00] border border-gray-400 dark:border-gray-800 hover:border-blue-300 dark:hover:border-sky-800 transition-all"
        >
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto ">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800">
                  <th
                    className="text-left p-4 font-medium text-gray-600 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                    onClick={() => handleSort("name")}
                  >
                    <div className="flex items-center space-x-2">
                      <span>Name</span>
                      {getSortIcon("name")}
                    </div>
                  </th>
                  <th
                    className="text-left p-4 font-medium text-gray-600 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                    onClick={() => handleSort("type")}
                  >
                    <div className="flex items-center space-x-2">
                      <span>Type</span>
                      {getSortIcon("type")}
                    </div>
                  </th>
                  <th
                    className="text-right p-4 font-medium text-gray-600 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
                    onClick={() => handleSort("balance")}
                  >
                    <div className="flex items-center justify-end space-x-2">
                      <span>Balance</span>
                      {getSortIcon("balance")}
                    </div>
                  </th>
                  <th className="text-center p-4 font-medium text-gray-600 dark:text-gray-400">
                    Status
                  </th>
                  <th className="text-center p-4 font-medium text-gray-600 dark:text-gray-400">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredAccounts.map((account) => {
                  const AccountIcon = getAccountIcon(account.type);
                  return (
                    <tr
                      key={account.id}
                      className="border-b border-gray-50 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          <div className="h-10 w-10 bg-finmate-primary/10 rounded-lg flex items-center justify-center">
                            <AccountIcon className="h-5 w-5 text-finmate-primary" />
                          </div>
                          <div>
                            <div className="font-medium text-gray-900 dark:text-gray-100">
                              {account.name}
                            </div>
                            {account.isBankAccount && account.bankName && (
                              <div className="text-sm text-gray-500 dark:text-gray-400">
                                {account.bankName}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                            {account.type}
                          </span>
                          {account.isBankAccount && (
                            <Badge variant="secondary" className="text-xs">
                              Synced
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        <span
                          className={cn(
                            "font-semibold text-lg flex",
                            account.balance >= 0
                              ? "text-finmate-secondary"
                              : "text-red-500 dark:text-red-400",
                          )}
                        >
                          {account.balance < 0 && (
                            <span className="inline-block align-middle mr-1" title="Negative Balance">
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-4 w-4 text-red-500 dark:text-red-400"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                                style={{ display: "inline", verticalAlign: "middle" }}
                              >
                                <line x1="6" y1="12" x2="18" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                              </svg>
                            </span>
                          )}
                          <FormatTaka amount={Math.abs(account.balance)} />
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <Badge variant="default" className="text-xs">
                          {account.status}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center space-x-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(account)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {account.isBankAccount && account.apiKey && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCopyApiKey(account.apiKey)}
                              title="Copy API Key"
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                          )}
                          {account.type === "cash" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleConnectWallet(account)}
                              title="Connect Physical Wallet"
                            >
                              <Bluetooth className="h-4 w-4 text-blue-500" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openDeleteDialog(account)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {filteredAccounts.map((account) => {
              const AccountIcon = getAccountIcon(account.type);
              return (
                                  <div
                    key={account.id}
                    className="border border-gray-100 dark:border-gray-800 rounded-lg p-4 space-y-3"
                  >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="h-10 w-10 bg-finmate-primary/10 rounded-lg flex items-center justify-center">
                        <AccountIcon className="h-5 w-5 text-finmate-primary" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100">
                          {account.name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                          {account.type}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={cn(
                          "font-semibold text-lg flex items-center justify-end",
                          account.balance >= 0
                            ? "text-finmate-secondary"
                            : "text-red-500 dark:text-red-400",
                        )}
                      >
                        {account.balance < 0 && (
                          <span className="inline-block align-middle mr-1" title="Negative Balance">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-4 w-4 text-red-500 dark:text-red-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={2}
                              style={{ display: "inline", verticalAlign: "middle" }}
                            >
                              <line x1="6" y1="12" x2="18" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                          </span>
                        )}
                        <FormatTaka amount={Math.abs(account.balance)} />
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {account.isBankAccount && (
                        <Badge variant="secondary" className="text-xs">
                          Synced
                        </Badge>
                      )}
                      <Badge variant="default" className="text-xs">
                        {account.status}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(account)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      {account.isBankAccount && account.apiKey && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyApiKey(account.apiKey)}
                          title="Copy API Key"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      )}
                      {account.type === "cash" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleConnectWallet(account)}
                          title="Connect Physical Wallet"
                        >
                          <Bluetooth className="h-4 w-4 text-blue-500" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(account)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredAccounts.length === 0 && (
            <div className="text-center py-12">
              <Building2 className="h-12 w-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                No accounts found
              </h3>
              <p className="text-gray-600 dark:text-gray-400">
                {searchTerm || filterType !== "all"
                  ? "Try adjusting your search or filter criteria"
                  : "Get started by adding your first account"}
              </p>
            </div>
          )}
        </GlassCard>

        {/* Add/Edit Account Dialog */}
        <Dialog
          open={isAddDialogOpen || isEditDialogOpen}
          onOpenChange={(open) => {
            if (!open) {
              setIsAddDialogOpen(false);
              setIsEditDialogOpen(false);
              setSelectedAccount(null);
              resetForm();
            }
          }}
        >
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {isEditDialogOpen ? "Edit Account" : "Add New Account"}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Account Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Chase Checking"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className={errors.name ? "border-red-500" : ""}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-500 dark:text-red-400">{errors.name}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="type">Account Type *</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) =>
                      setFormData({ ...formData, type: value })
                    }
                  >
                    <SelectTrigger
                      className={errors.type ? "border-red-500" : ""}
                    >
                      <SelectValue placeholder="Select account type" />
                    </SelectTrigger>
                    <SelectContent>
                      {accountTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          <div className="flex items-center space-x-2">
                            <type.icon className="h-4 w-4" />
                            <span>{type.label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.type && (
                    <p className="text-sm text-red-500 dark:text-red-400">{errors.type}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="initialBalance">Initial Balance *</Label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                        $
                      </span>
                      <Input
                        id="initialBalance"
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={formData.initialBalance}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            initialBalance: e.target.value,
                          })
                        }
                        className={`pl-8 ${errors.initialBalance ? "border-red-500" : ""}`}
                      />
                    </div>
                    {errors.initialBalance && (
                      <p className="text-sm text-red-500 dark:text-red-400">
                        {errors.initialBalance}
                      </p>
                    )}
                  </div>

                  {isEditDialogOpen && (
                    <div className="space-y-2">
                      <Label htmlFor="currentBalance">Current Balance</Label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                          $
                        </span>
                        <Input
                          id="currentBalance"
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          value={formData.currentBalance}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              currentBalance: e.target.value,
                            })
                          }
                          className="pl-8"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <Separator />

              {/* Bank Synchronization */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="isBankAccount">Bank Synchronization</Label>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Enable automatic transaction syncing with your bank
                    </p>
                  </div>
                  <Switch
                    id="isBankAccount"
                    checked={formData.isBankAccount}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, isBankAccount: checked })
                    }
                  />
                </div>

                {formData.isBankAccount && (
                  <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-900 border dark:border-gray-500 rounded-lg">
                    <div className="space-y-2">
                      <Label htmlFor="bankName">Bank Name *</Label>
                      <Select
                        value={formData.bankName}
                        onValueChange={(value) =>
                          setFormData({ ...formData, bankName: value })
                        }
                      >
                        <SelectTrigger className={errors.bankName ? "border-red-500" : ""}>
                          <SelectValue placeholder="Select your bank" />
                        </SelectTrigger>
                        <SelectContent>
                          {bankOptions.map((bank) => (
                            <SelectItem key={bank.value} value={bank.value}>
                              {bank.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.bankName && (
                        <p className="text-sm text-red-500 dark:text-red-400">
                          {errors.bankName}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="accountNumber">Account Number *</Label>
                        <Input
                          id="accountNumber"
                          placeholder="****1234"
                          value={formData.accountNumber}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              accountNumber: e.target.value,
                            })
                          }
                          className={
                            errors.accountNumber ? "border-red-500" : ""
                          }
                        />
                        {errors.accountNumber && (
                          <p className="text-sm text-red-500 dark:text-red-400">
                            {errors.accountNumber}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="cardNumber">Card Number</Label>
                        <Input
                          id="cardNumber"
                          placeholder="****5678 (optional)"
                          value={formData.cardNumber}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              cardNumber: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    {isEditDialogOpen && selectedAccount?.apiKey && (
                      <div className="space-y-2">
                        <Label htmlFor="apiKey">API Key</Label>
                        <div className="flex space-x-2">
                          <Input
                            id="apiKey"
                            value={selectedAccount.apiKey}
                            type={showApiKey ? "text" : "password"}
                            readOnly
                            className="font-mono text-sm"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowApiKey(!showApiKey)}
                          >
                            {showApiKey ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              handleCopyApiKey(selectedAccount.apiKey)
                            }
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-2"
                          onClick={() => handleRegenerateApiKey(selectedAccount.id)}
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Regenerate API Key
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="mt-2 ml-2"
                          onClick={() => handleSyncTransactions(selectedAccount.id)}
                        >
                          <RefreshCw className="h-4 w-4 mr-2" />
                          Sync Transactions
                        </Button>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                          Use this API key to connect your bank account to our SMS processing service.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="space-x-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddDialogOpen(false);
                  setIsEditDialogOpen(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={
                  isEditDialogOpen ? handleEditAccount : handleAddAccount
                }
                disabled={isLoading}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : isEditDialogOpen ? (
                  <Check className="h-4 w-4 mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                {isEditDialogOpen ? "Update Account" : "Create Account"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <span>Delete Account</span>
              </AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete{" "}
                <span className="font-semibold">{selectedAccount?.name}</span>?
                This action cannot be undone and will also delete all associated
                transactions.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setSelectedAccount(null)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteAccount}
                className="bg-red-500 hover:bg-red-600 text-white"
                disabled={isLoading}
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Delete Account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <BankSyncModal
          isOpen={isBankSyncModalOpen && isSubscribed}
          onClose={() => setIsBankSyncModalOpen(false)}
          account={selectedAccount}
        />

        {/* Add Wallet Modal */}
        <BluetoothWalletModal
          isOpen={isWalletModalOpen && isSubscribed}
          onClose={() => setIsWalletModalOpen(false)}
          account={selectedAccount}
        />

        {/* Fin-Mate Pro Subscription Modal */}
        <SubscriptionModal
          isOpen={isSubscriptionModalOpen}
          onClose={() => setIsSubscriptionModalOpen(false)}
          triggerFeature={subscriptionTriggerFeature}
        />
      </div>
    </ResponsiveLayout>
  );
};

export default Accounts;
