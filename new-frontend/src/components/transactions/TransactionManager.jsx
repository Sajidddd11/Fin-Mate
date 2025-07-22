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
  const { transactions, isLoading, refetch } = useTransactions();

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
        return new Date(b.date) - new Date(a.date);
      } else {
        return new Date(a.date) - new Date(b.date);
      }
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
      color: #222 !important;
      border-radius: 0.5rem;
      border: 1px solid #e5e7eb;
    }
    body:not(.dark) .MuiPickersDay-root {
      color: #222 !important;
    }
    body:not(.dark) .MuiPickersDay-root.Mui-selected {
      background: #6366f1 !important;
      color: #fff !important;
    }
    body:not(.dark) .MuiPickersDay-root.Mui-disabled {
      color: #bdbdbd !important;
    }
    body:not(.dark) .MuiPickersCalendarHeader-label {
      color: #222 !important;
    }
    body:not(.dark) .MuiPickersArrowSwitcher-root button {
      color: #222 !important;
    }
  `;

  return (
    <>
      <style>{pickerGlobalStyles}</style>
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
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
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
            <div className="flex justify-between w-full gap-3 mb-6 bg-white dark:bg-gray-900/80 rounded-lg p-4 border border-gray-200 dark:border-gray-700 overflow-x-auto">
              {/* Search Input */}
              <div className="flex flex-col gap-0.5 items-start">
                <label className="text-sm mr-2 dark:text-gray-400">
                  Search :
                </label>
                <div className="relative w-[220px] min-w-0 h-8">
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
                                "w-full h-8 text-xs rounded-md dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700",
                              InputProps: {
                                sx: {
                                  color: "white",
                                  fontSize: "0.8rem",
                                  borderRadius: "0.375rem",
                                  height: 32,
                                  "& .MuiSvgIcon-root": {
                                    color: "#e5e7eb",
                                    fontSize: 18,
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
                                "w-full h-8 text-xs rounded-md dark:bg-gray-800 dark:text-gray-100 dark:border-gray-700",
                              InputProps: {
                                sx: {
                                  color: "white",
                                  fontSize: "0.8rem",
                                  borderRadius: "0.375rem",
                                  height: 32,
                                  "& .MuiSvgIcon-root": {
                                    color: "#e5e7eb",
                                    fontSize: 18,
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
            <GlassCard variant="premium" className="hover:scale-[1.00]">
              {isLoading ? (
                <div className="flex items-center justify-center p-8">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400 dark:text-gray-500" />
                </div>
              ) : filteredTransactions.length > 0 ? (
                <div className="space-y-4">
                  {filteredTransactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="flex flex-col md:flex-row md:items-center md:justify-between p-4 border border-gray-100 dark:border-gray-800 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    >
                      <div className="flex items-center space-x-4 w-full md:w-auto">
                        <div
                          className={`w-10 h-10 rounded-full flex items-center justify-center ${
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
                        <div>
                          <h3 className="font-medium text-gray-900 dark:text-gray-100">
                            {transaction.description}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {transaction.category} •{" "}
                            {new Date(transaction.date).toLocaleDateString()}{" "}
                            <span className="ml-2 text-xs text-gray-400">
                              {new Date(transaction.date).toLocaleTimeString(
                                [],
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                },
                              )}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="text-right mt-2 md:mt-0">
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
                          {transaction.from_account?.name ||
                            transaction.to_account?.name ||
                            "Unknown account"}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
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
    </>
  );
};
