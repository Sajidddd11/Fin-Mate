import React, { useState } from "react";
import {
  Search,
  Filter,
  Plus,
  Download,
  Upload,
  Loader2,
  RefreshCw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit,
  Trash,
} from "lucide-react";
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
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDateFns } from "@mui/x-date-pickers/AdapterDateFns";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog";

export const TransactionManager = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [isAddTransactionModalOpen, setIsAddTransactionModalOpen] =
    useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const dateBtnRef = useRef(null);
  const [popoverStyle, setPopoverStyle] = useState({ top: 0, left: 0 });
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);

  // Edit/delete modal state
  const [editTransaction, setEditTransaction] = useState(null);
  const [deleteTransactionId, setDeleteTransactionId] = useState(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  useEffect(() => {
    if (datePopoverOpen && dateBtnRef.current) {
      const rect = dateBtnRef.current.getBoundingClientRect();
      const popoverWidth = 280;
      let left = rect.left + window.scrollX;
      // Clamp so popover doesn't overflow right edge
      if (left + popoverWidth > window.innerWidth - 8) {
        left = Math.max(window.innerWidth - popoverWidth - 8, 8);
      }
      // Clamp so popover doesn't overflow left edge
      if (left < 8) {
        left = 8;
      }
      setPopoverStyle({
        top: rect.bottom + window.scrollY + 8,
        left,
      });
    }
  }, [datePopoverOpen]);

  useEffect(() => {
    if (!datePopoverOpen) return;
    function handle(e) {
      const popover = document.getElementById("date-popover");
      // Use composedPath for shadow DOM support
      const path = e.composedPath ? e.composedPath() : [];
      const isInPicker = path.some(
        (el) =>
          el?.classList?.contains("MuiPickersPopper-root") ||
          el?.classList?.contains("MuiDialog-root") ||
          (el?.className &&
            typeof el.className === "string" &&
            el.className.includes("MuiPickers")),
      );
      if (
        dateBtnRef.current &&
        !dateBtnRef.current.contains(e.target) &&
        !popover?.contains(e.target) &&
        !isInPicker
      ) {
        setDatePopoverOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === "Escape") setDatePopoverOpen(false);
    }
    document.addEventListener("mousedown", handle);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handle);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [datePopoverOpen]);

  // Use the useTransactions hook to fetch transactions
  const { transactions, isLoading, isRefetching, refetch, updateTransaction, deleteTransaction } = useTransactions();

  // Add a handler for the refresh button
  const handleRefresh = () => {
    refetch();
    toast({
      title: "Refreshing transactions",
      description: "Your transaction list is being updated.",
    });
  };

  // Add at the top of the component
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("recent");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Filter and sort logic
  const filteredTransactions = transactions
    .filter((transaction) => {
      if (categoryFilter !== "all" && transaction.type !== categoryFilter)
        return false;
      if (startDate && new Date(transaction.date) < new Date(startDate))
        return false;
      if (endDate && new Date(transaction.date) > new Date(endDate))
        return false;
      if (
        searchTerm &&
        !transaction.description
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase()) &&
        !transaction.category?.toLowerCase().includes(searchTerm.toLowerCase())
      )
        return false;
      return true;
    })
    .sort((a, b) => {
      if (sortOrder === "recent") {
        // Sort by date and time, most recent first
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      } else {
        // Oldest first
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
    });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const transactionsPerPage = 10;
  const totalPages = Math.ceil(
    filteredTransactions.length / transactionsPerPage,
  );
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * transactionsPerPage,
    currentPage * transactionsPerPage,
  );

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

  // Handler for edit
  const handleEdit = (transaction) => {
    setEditTransaction(transaction);
  };
  // Handler for delete
  const handleDelete = (id) => {
    setDeleteTransactionId(id);
    setIsDeleteDialogOpen(true);
  };

  // Helper to get DatePicker input text color based on Tailwind dark mode
  function getDatePickerTextColor() {
    if (
      typeof document !== "undefined" &&
      document.body.classList.contains("dark")
    ) {
      return "#111111";
    }
    return "#111827";
  }

  // Helper to get DatePicker input sx based on dark mode
  function getDatePickerInputSx() {
    const isDark =
      typeof document !== "undefined" &&
      document.body.classList.contains("dark");
    return {
      color: isDark ? "#f3f4f6" : "#111827",
      backgroundColor: isDark ? "#1f2937" : "#fff",
      fontSize: "0.8rem",
      borderRadius: "0.375rem",
      height: 32,
      "& .MuiInputBase-input": {
        color: isDark ? "#f3f4f6" : "#111827",
        backgroundColor: isDark ? "#1f2937" : "#fff",
      },
      "& .MuiSvgIcon-root": {
        color: isDark ? "#e5e7eb" : "#6b7280",
        fontSize: 18,
      },
    };
  }

  // Global style for MUI DatePicker popup dark/light mode
  const pickerGlobalStyles = `
    body.dark .MuiPickersPopper-root .MuiPaper-root {
      background: #181a20 !important;
      color: #f3f4f6 !important;
      border-radius: 0.5rem;
      border: 1px solid #374151;
    }
    body.dark .MuiPickersDay-root {
      color: #f3f4f6 !important;
    }
    body.dark .MuiPickersDay-root.Mui-selected {
      background: #6366f1 !important;
      color: #fff !important;
    }
    body.dark .MuiPickersDay-root.Mui-disabled {
      color: #6b7280 !important;
    }
    body.dark .MuiPickersCalendarHeader-label {
      color: #f3f4f6 !important;
    }
    body.dark .MuiPickersArrowSwitcher-root button {
      color: #f3f4f6 !important;
    }
    body:not(.dark) .MuiPickersPopper-root .MuiPaper-root {
      background: #fff !important;
      color: #111 !important;
      border-radius: 0.5rem;
      border: 1px solid #e5e7eb;
    }
    body:not(.dark) .MuiPickersDay-root {
      color: #111 !important;
    }
    body:not(.dark) .MuiPickersDay-root.Mui-selected {
      background: #6366f1 !important;
      color: #fff !important;
    }
    body:not(.dark) .MuiPickersDay-root.Mui-disabled {
      color: #bdbdbd !important;
    }
    body:not(.dark) .MuiPickersCalendarHeader-label {
      color: #111 !important;
    }
    body:not(.dark) .MuiPickersArrowSwitcher-root button {
      color: #111 !important;
    }
    body:not(.dark) .MuiInputBase-root, body:not(.dark) .MuiInputBase-input {
      background: #fff !important;
      color: #111 !important;
    }
    body:not(.dark) .MuiOutlinedInput-notchedOutline {
      border-color: #e5e7eb !important;
    }
  `;

  return (
    <>
      <style>{pickerGlobalStyles}</style>
      {/* Custom style to force DatePicker input text white in dark mode */}
      <style>{`
        body.dark .MuiInputBase-input {
          color: #fff !important;
        }
      `}</style>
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
              className="flex"
              onClick={() => setIsExportModalOpen(true)}
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={isRefetching}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefetching ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button
              className="hidden md:flex bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              onClick={() => setIsAddTransactionModalOpen(true)}
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Transaction
            </Button>
          </div>
        </div>

        {/* Search and Filter Bar */}
        {/* Remove the old GlassCard search bar here */}

        {/* Transaction Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          {/* <TabsList className="grid w-full grid-cols-4 dark:bg-gray-900 dark:border-gray-700">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="income">Income</TabsTrigger>
            <TabsTrigger value="expense">Expense</TabsTrigger>
            <TabsTrigger value="transfer">Transfer</TabsTrigger>
          </TabsList> */}

          <TabsContent value={activeTab} className="mt-6">
            {/* MOBILE: Only show search bar and filter button */}
            <div className="flex items-center gap-2 mb-4 md:hidden">
              <div className="relative flex-1">
                <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400 dark:text-gray-500" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 h-8 text-sm rounded-md w-full"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8 flex-shrink-0"
                onClick={() => setIsMobileFilterOpen(true)}
                aria-label="Open Filters"
              >
                <Filter className="h-4 w-4" />
              </Button>
            </div>
            {/* DESKTOP: Show full filter bar */}
            <div className="hidden md:flex justify-between w-full gap-3 mb-6 bg-white dark:bg-gray-900/80 rounded-lg p-4 border border-gray-200 dark:border-gray-700 overflow-x-auto">
              {/* Search Input */}
              <div className="flex flex-col gap-0.5 items-start">
                <label className="text-sm mr-2 dark:text-gray-400">
                  Search :
                </label>
                <div className="relative w-[320px] min-w-0 h-8">
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-3.5 w-3.5 text-gray-400 dark:text-gray-500" />
                  <Input
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 h-8 text-sm rounded-md w-full"
                  />
                </div>
              </div>
              <div className="flex items-center gap-4">
                {/* Category Filter as Select */}
                <div className="flex flex-col items-start gap-0.5 min-w-[120px] ">
                  <label className="text-sm mr-2 dark:text-gray-400">
                    Category:
                  </label>
                  <Select
                    value={categoryFilter}
                    onValueChange={setCategoryFilter}
                  >
                    <SelectTrigger
                      className="w-[140px] text-sm dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 bg-white border-gray-200 text-gray-900 h-8 rounded-md
                    focus:outline-none focus:ring-2 focus:ring-finmate-primary/60 focus:border-finmate-primary/60
                    dark:focus:ring-finmate-primary/60 dark:focus:border-finmate-primary/60
                    placeholder:text-gray-400 dark:placeholder:text-gray-500
                    transition-all"
                      aria-label="Category Filter"
                    >
                      <span className="capitalize">
                        {categoryFilter === "all"
                          ? "All"
                          : categoryFilter.charAt(0).toUpperCase() +
                            categoryFilter.slice(1)}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="transfer">Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* Sorting Filter */}
                <div className="flex flex-col gap-0.5 items-start min-w-[120px]">
                  <label className="text-sm mr-2 dark:text-gray-400">
                    Sort:
                  </label>
                  <Select value={sortOrder} onValueChange={setSortOrder}>
                    <SelectTrigger
                      className="min-w-[150px] text-sm dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 bg-white border-gray-200 text-gray-900 h-8 rounded-md
                    focus:outline-none focus:ring-2 focus:ring-finmate-primary/60 focus:border-finmate-primary/60
                    dark:focus:ring-finmate-primary/60 dark:focus:border-finmate-primary/60
                    placeholder:text-gray-400 dark:placeholder:text-gray-500
                    transition-all"
                      aria-label="Sort Order"
                    >
                      <span>
                        {sortOrder === "recent"
                          ? "Recent First"
                          : sortOrder === "old"
                            ? "Old First"
                            : ""}
                      </span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recent">Recent First</SelectItem>
                      <SelectItem value="old">Old First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {/* Date Range Filter */}
                <div className="flex flex-col gap-0.5 items-start min-w-[120px]">
                  <label className="text-sm mr-2 dark:text-gray-400">
                    Date:
                  </label>
                  <div>
                    <button
                      ref={dateBtnRef}
                      type="button"
                      className="px-4 text-sm dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700 bg-white  text-gray-900 h-8 rounded-md
                        focus:outline-none focus:ring-2 focus:ring-finmate-primary/60 focus:border-finmate-primary/60
                        dark:focus:ring-finmate-primary/60 dark:focus:border-finmate-primary/60
                        placeholder:text-gray-400 dark:placeholder:text-gray-500
                        transition-all flex items-center gap-2 border border-gray-400"
                      onClick={() => setDatePopoverOpen((v) => !v)}
                      aria-label="Date Range Filter"
                    >
                      <Calendar className="h-4 w-4 mr-1" />
                      <span className="capitalize">
                        {startDate && endDate
                          ? `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`
                          : "Pick Date"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {datePopoverOpen && (
                <div
                  id="date-popover"
                  className="z-[10] fixed bg-white dark:bg-gray-900 rounded-lg shadow-lg p-3 border border-gray-200 dark:border-gray-700 text-xs"
                  style={{
                    top: popoverStyle.top,
                    left: popoverStyle.left,
                    minWidth: 180,
                    maxWidth: 220,
                  }}
                >
                  <h3 className="text-base font-semibold mb-3 text-gray-900 dark:text-gray-100">
                    Select Date Range
                  </h3>
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <div className="flex flex-col gap-2 items-center mb-2 w-full">
                      <div className="w-full">
                        <label className="block text-xs mb-1 dark:text-gray-200">
                          From:
                        </label>
                        <DatePicker
                          value={startDate ? new Date(startDate) : null}
                          onChange={(date) =>
                            setStartDate(
                              date ? date.toISOString().slice(0, 10) : "",
                            )
                          }
                          slotProps={{
                            textField: {
                              size: "small",
                              className:
                                "w-full h-8 text-xs rounded-md border border-gray-300 dark:border-gray-700 bg-white text-gray-400 dark:bg-gray-800",
                              inputProps: {
                                style: { color: getDatePickerTextColor() },
                              },
                              InputProps: {
                                sx: {
                                  fontSize: "0.8rem",
                                  borderRadius: "0.375rem",
                                  height: 32,
                                  "& .MuiSvgIcon-root": {
                                    fontSize: 18,
                                    color: "#6b7280",
                                  },
                                },
                              },
                            },
                          }}
                          format="yyyy-MM-dd"
                          disablePortal={false}
                          PopperProps={{ style: { zIndex: 13000 } }}
                        />
                      </div>
                      <div className="w-full">
                        <label className="block text-xs mb-1 dark:text-gray-200">
                          To:
                        </label>
                        <DatePicker
                          value={endDate ? new Date(endDate) : null}
                          onChange={(date) =>
                            setEndDate(
                              date ? date.toISOString().slice(0, 10) : "",
                            )
                          }
                          slotProps={{
                            textField: {
                              size: "small",
                              className:
                                "w-full h-8 text-xs rounded-md border border-gray-300 dark:border-gray-700 bg-white text-gray-900 dark:bg-gray-800",
                              inputProps: {
                                style: { color: getDatePickerTextColor() },
                              },
                              InputProps: {
                                sx: {
                                  fontSize: "0.8rem",
                                  borderRadius: "0.375rem",
                                  height: 32,
                                  "& .MuiSvgIcon-root": {
                                    fontSize: 18,
                                    color: "#6b7280",
                                  },
                                },
                              },
                            },
                          }}
                          format="yyyy-MM-dd"
                          disablePortal={false}
                          PopperProps={{ style: { zIndex: 13000 } }}
                        />
                      </div>
                    </div>
                    {/* Global dark/light mode for MUI calendar popup */}
                    {/* <style>{pickerGlobalStyles}</style> */}
                  </LocalizationProvider>
                  <div className="flex justify-end gap-2">
                    <button
                      className="mt-2 px-3 py-1.5 rounded-md bg-gray-200 text-gray-700 hover:bg-gray-300 transition text-xs dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                      onClick={() => {
                        setStartDate("");
                        setEndDate("");
                        setDatePopoverOpen(false);
                      }}
                    >
                      Clear
                    </button>
                    <button
                      className="mt-2 px-3 py-1.5 rounded-md bg-finmate-primary text-white hover:bg-finmate-secondary transition text-xs"
                      onClick={() => setDatePopoverOpen(false)}
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>


        {/* Transaction List */}
        <GlassCard variant="premium" className="hover:scale-[1.00] p-2 md:p-6">
          {isLoading || isRefetching ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400 dark:text-gray-500" />
            </div>
          ) : filteredTransactions.length > 0 ? (
            <>
              <div className="space-y-4">
                {paginatedTransactions.map((transaction) => {
                  console.log("Transaction:", transaction);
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
                              {transaction.category}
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
                              {transaction.from_account?.name ||
                                transaction.to_account?.name ||
                                "Unknown account"}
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
                        {/* Edit/Delete Buttons */}
                        <div className="ml-4 flex flex-col gap-2 items-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-gray-500 hover:text-finmate-primary"
                            onClick={() => handleEdit(transaction)}
                            aria-label="Edit Transaction"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-gray-500 hover:text-red-500"
                            onClick={() => handleDelete(transaction.id)}
                            aria-label="Delete Transaction"
                          >
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-2 mt-8">
                  {/* First Page Button */}
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-8 w-8"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(1)}
                    aria-label="First Page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <ChevronLeft className="h-4 w-4 -ml-4" />
                  </Button>
                  
                  {/* Previous Page Button */}
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-8 w-8"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous Page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  {(() => {
                    const maxVisiblePages = 5; // Maximum number of page buttons to show
                    const pages = [];
                    
                    // Always show first page
                    if (currentPage > 3) {
                      pages.push(
                        <Button
                          key={1}
                          size="icon"
                          variant={1 === currentPage ? "default" : "outline"}
                          className={`h-8 w-8 ${1 === currentPage ? "bg-finmate-primary text-white" : ""}`}
                          onClick={() => setCurrentPage(1)}
                          aria-label={`Page 1`}
                        >
                          1
                        </Button>
                      );
                      
                      // Show ellipsis if not directly after first page
                      if (currentPage > 4) {
                        pages.push(
                          <span key="ellipsis-start" className="px-1">
                            ...
                          </span>
                        );
                      }
                    }
                    
                    // Calculate start and end page numbers
                    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
                    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
                    
                    // Adjust if we're near the end
                    if (endPage - startPage < maxVisiblePages - 1) {
                      startPage = Math.max(1, endPage - maxVisiblePages + 1);
                    }
                    
                    // Generate page buttons for the current range
                    for (let i = startPage; i <= endPage; i++) {
                      if (i <= totalPages && i >= 1 && 
                          // Don't duplicate first or last page buttons
                          !(i === 1 && currentPage > 3) && 
                          !(i === totalPages && currentPage < totalPages - 2)) {
                        pages.push(
                          <Button
                            key={i}
                            size="icon"
                            variant={i === currentPage ? "default" : "outline"}
                            className={`h-8 w-8 ${i === currentPage ? "bg-finmate-primary text-white" : ""}`}
                            onClick={() => setCurrentPage(i)}
                            aria-label={`Page ${i}`}
                          >
                            {i}
                          </Button>
                        );
                      }
                    }
                    
                    // Show ellipsis before last page if needed
                    if (currentPage < totalPages - 3) {
                      pages.push(
                        <span key="ellipsis-end" className="px-1">
                          ...
                        </span>
                      );
                    }
                    
                    // Always show last page if not already included
                    if (currentPage < totalPages - 2) {
                      pages.push(
                        <Button
                          key={totalPages}
                          size="icon"
                          variant={totalPages === currentPage ? "default" : "outline"}
                          className={`h-8 w-8 ${totalPages === currentPage ? "bg-finmate-primary text-white" : ""}`}
                          onClick={() => setCurrentPage(totalPages)}
                          aria-label={`Page ${totalPages}`}
                        >
                          {totalPages}
                        </Button>
                      );
                    }
                    
                    return pages;
                  })()}
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-8 w-8"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    aria-label="Next Page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  
                  {/* Last Page Button */}
                  <Button
                    size="icon"
                    variant="outline"
                    className="h-8 w-8"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(totalPages)}
                    aria-label="Last Page"
                  >
                    <ChevronRight className="h-4 w-4" />
                    <ChevronRight className="h-4 w-4 -ml-4" />
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500 dark:text-gray-400">
                No transactions found
              </p>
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

        {/* MOBILE FILTER DRAWER (always mounted for transition) */}
        {isMobileFilterOpen && (
          <div
            className="fixed inset-0 z-20 bg-black/40 transition-opacity duration-300 opacity-100"
            onClick={() => setIsMobileFilterOpen(false)}
          />
        )}
        <div
          className={`fixed top-0 right-0 h-full w-9/12 max-w-xs bg-white dark:bg-gray-900 z-50 shadow-lg flex flex-col p-6 transition-transform duration-300 ease-in-out ${isMobileFilterOpen ? "translate-x-0" : "translate-x-full"} pointer-events-auto`}
          style={{ willChange: "transform" }}
        >
          <div className="flex items-center justify-between mb-4 pt-14">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Filters
            </h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileFilterOpen(false)}
              aria-label="Close Filters"
            >
              <span className="sr-only">Close</span>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </Button>
          </div>
          {/* Filter Elements as category/select buttons */}
          <div className="flex flex-col gap-6 flex-1 overflow-y-auto">
            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium mb-2 dark:text-gray-400">
                Category
              </label>
              <div className="flex flex-wrap gap-2">
                {["all", "income", "expense", "transfer"].map((cat) => (
                  <button
                    key={cat}
                    className={`px-4 py-1.5 rounded-lg border text-sm font-medium transition-colors ${categoryFilter === cat ? "bg-finmate-primary text-white border-finmate-primary" : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"}`}
                    onClick={() => setCategoryFilter(cat)}
                    type="button"
                  >
                    {cat === "all"
                      ? "All"
                      : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            {/* Sort Filter */}
            <div>
              <label className="block text-sm font-medium mb-2 dark:text-gray-400">
                Sort
              </label>
              <div className="flex gap-2">
                <button
                  className={`px-4 py-1.5 rounded-lg border text-sm font-medium transition-colors ${sortOrder === "recent" ? "bg-finmate-primary text-white border-finmate-primary" : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"}`}
                  onClick={() => setSortOrder("recent")}
                  type="button"
                >
                  Recent First
                </button>
                <button
                  className={`px-4 py-1.5 rounded-lg border text-sm font-medium transition-colors ${sortOrder === "old" ? "bg-finmate-primary text-white border-finmate-primary" : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700"}`}
                  onClick={() => setSortOrder("old")}
                  type="button"
                >
                  Old First
                </button>
              </div>
            </div>
            {/* Date Range Filter (From/To fields) */}
            <div>
              <label className="block text-sm font-medium mb-2 dark:text-gray-400">
                Select period
              </label>
              <div>
                <div className="flex flex-col gap-1 items-start ml-2">
                  <label className="block text-xs font-medium dark:text-gray-400">
                    From
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="px-3 py-1.5 rounded-md border text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-finmate-primary/60 focus:border-finmate-primary/60"
                  />
                </div>
                <span className="text-gray-400 ml-2">---</span>
                <div className="flex flex-col gap-1 items-start ml-2">
                  <label className="block text-xs font-medium dark:text-gray-400">
                    To
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="px-3 py-1.5 rounded-md border text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 focus:outline-none focus:ring-2 focus:ring-finmate-primary/60 focus:border-finmate-primary/60"
                  />
                </div>
              </div>
            </div>
          </div>
          {/* Apply Button */}
          <Button
            className="mt-6 w-full bg-finmate-primary text-white hover:bg-finmate-secondary text-base py-2 rounded-lg"
            onClick={() => setIsMobileFilterOpen(false)}
          >
            Apply
          </Button>
        </div>

        <AddTransactionModal
          isOpen={isAddTransactionModalOpen}
          onClose={() => setIsAddTransactionModalOpen(false)}
        />

        <ExportReportModal
          isOpen={isExportModalOpen}
          onClose={() => setIsExportModalOpen(false)}
        />

        {/* Edit Transaction Modal */}
        {editTransaction && (
          <AddTransactionModal
            isOpen={!!editTransaction}
            onClose={() => setEditTransaction(null)}
            initialValues={editTransaction}
            mode="edit"
            hideOneButton // <-- Pass a prop to hide one button in the modal
            onSubmit={(data) => {
              updateTransaction({ id: editTransaction.id, data });
              setEditTransaction(null);
            }}
          />
        )}
        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Transaction</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this transaction? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setIsDeleteDialogOpen(false)}>
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (deleteTransactionId) {
                    deleteTransaction(deleteTransactionId);
                    setDeleteTransactionId(null);
                    setIsDeleteDialogOpen(false);
                  }
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </>
  );
};
