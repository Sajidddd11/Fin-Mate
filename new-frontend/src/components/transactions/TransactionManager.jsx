import React, { useState } from "react";
import { Search, Filter, Plus, Download, Upload, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GlassCard } from "@/components/ui/glass-card";
import { Badge } from "@/components/ui/badge";
import { AddTransactionModal } from "@/components/modals/AddTransactionModal";
import { ExportReportModal } from "@/components/modals/ExportReportModal";
import { useToast } from "@/hooks/use-toast";
import { useTransactions } from "@/hooks/useApi";
import { formatCurrency } from "@/lib/utils";
import FormatTaka from "@/components/ui/FormatTaka";

export const TransactionManager = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  
  // Use the useTransactions hook to fetch transactions
  const { transactions, isLoading, refetch } = useTransactions();

  // Filter transactions based on active tab and search term
  const filteredTransactions = transactions.filter(transaction => {
    // Filter by type based on active tab
    if (activeTab !== "all" && transaction.type !== activeTab) {
      return false;
    }
    
    // Filter by search term
    if (searchTerm && !transaction.description?.toLowerCase().includes(searchTerm.toLowerCase()) &&
        !transaction.category?.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    
    return true;
  });

  const handleImport = () => {
    // Create a file input element
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.xlsx,.xls";
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        toast({
          title: "Import Started! 📤",
          description: `Processing ${file.name}. You'll be notified when complete.`,
        });
        // Here you would typically upload and process the file
      }
    };
    input.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100">
            Transactions
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Track and manage all your financial transactions
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {/* <Button
            variant="outline"
            size="sm"
            className="hidden md:flex"
            onClick={handleImport}
          >
            <Upload className="h-4 w-4 mr-2" />
            Import
          </Button> */}
          <Button
            variant="outline"
            size="sm"
            className="hidden md:flex"
            onClick={() => setIsExportModalOpen(true)}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button
            className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
            onClick={() => setIsAddTransactionModalOpen(true)}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Transaction
          </Button>
        </div>
      </div>

      {/* Search and Filter Bar */}
      <GlassCard variant="premium">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search transactions, categories, or descriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <Filter className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>

          {/* Mobile Import/Export buttons */}
          <div className="flex md:hidden items-center space-x-2">
            {/* <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={handleImport}
            >
              <Upload className="h-4 w-4 mr-2" />
              Import
            </Button> */}
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setIsExportModalOpen(true)}
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </GlassCard>

      {/* Transaction Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 dark:bg-gray-900 dark:border-gray-700">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="income">Income</TabsTrigger>
          <TabsTrigger value="expense">Expense</TabsTrigger>
          <TabsTrigger value="transfer">Transfer</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          <GlassCard variant="premium">
            {isLoading ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-8 w-8 animate-spin text-gray-400 dark:text-gray-500" />
              </div>
            ) : filteredTransactions.length > 0 ? (
              <div className="space-y-4">
                {filteredTransactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border border-gray-100 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    <div className="flex items-center space-x-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        transaction.type === 'income' ? 'bg-green-100 dark:bg-green-900' : 
                        transaction.type === 'expense' ? 'bg-red-100 dark:bg-red-900' : 'bg-blue-100 dark:bg-blue-900'
                      }`}>
                        {transaction.type === 'income' ? '💰' : 
                         transaction.type === 'expense' ? '💸' : '🔄'}
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900 dark:text-gray-100">
                          {transaction.description}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                          {transaction.category} • {new Date(transaction.date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`font-semibold text-lg ${
                          transaction.amount > 0
                            ? "text-finmate-secondary"
                            : "text-gray-900 dark:text-gray-100"
                        }`}
                      >
                        <FormatTaka amount={transaction.amount} />
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {transaction.from_account?.name || transaction.to_account?.name || "Unknown account"}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 dark:text-gray-400">No transactions found</p>
                <Button 
                  onClick={() => setIsAddTransactionModalOpen(true)}
                  className="mt-4"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Your First Transaction
                </Button>
              </div>
            )}
          </GlassCard>
        </TabsContent>
      </Tabs>

      <AddTransactionModal
        isOpen={isAddTransactionModalOpen}
        onClose={() => setIsAddTransactionModalOpen(false)}
      />

      <ExportReportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
};
