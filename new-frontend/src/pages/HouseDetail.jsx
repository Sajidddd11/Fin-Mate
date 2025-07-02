import React, { useState, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Plus,
  Eye,
  Utensils,
  Receipt,
  Users,
  Settings,
  RefreshCw,
  Trash2,
  UserPlus,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useParams } from "react-router-dom";
import { useHouseDetails, useHouseExpenses, useHouses } from "@/hooks/useApi";
import { formatCurrency } from "@/lib/utils";
import { format } from "date-fns";
import DailyMealCount from "@/components/dashboard/DailyMealCount";
import MealAttendance from "./MealAttendance";
import {
  HouseOverviewCard,
  QuickActionButton,
  ExpenseItem,
  MemberBalanceItem,
  HouseHeader,
  OverviewSection,
} from "@/components/house";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

const navigationTabs = [
  { id: "overview", label: "Overview", icon: Eye },
  { id: "meals", label: "Meals", icon: Utensils },
  { id: "expenses", label: "Expenses", icon: Receipt },
  { id: "members", label: "Members", icon: Users },
  { id: "settings", label: "Settings", icon: Settings },
];

const HouseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { houses = [] } = useHouses();
  const [activeTab, setActiveTab] = useState("overview");
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    address: "",
  });
  const [settingsData, setSettingsData] = useState({
    breakfast_factor: 0.5,
    lunch_factor: 1.0,
    dinner_factor: 1.0,
    breakfast_cutoff: "08:00",
    lunch_cutoff: "12:00",
    dinner_cutoff: "19:00",
  });
  const [errors, setErrors] = useState({});

  // Use the house details and expenses hooks
  const {
    house,
    isLoading: houseLoading,
    inviteMember,
    updateMember,
    removeMember,
    updateSettings,
    refetch: refetchHouse,
  } = useHouseDetails(id);

  const {
    expenses,
    summary,
    isLoading: expensesLoading,
    refetch: refetchExpenses,
  } = useHouseExpenses(id);

  const isLoading = houseLoading || expensesLoading;

  useEffect(() => {
    if (house) {
      setFormData({
        name: house.name || "",
        address: house.address || "",
      });
      if (house.settings) {
        setSettingsData({
          breakfast_factor: house.settings.breakfast_factor || 0.5,
          lunch_factor: house.settings.lunch_factor || 1.0,
          dinner_factor: house.settings.dinner_factor || 1.0,
          breakfast_cutoff: house.settings.breakfast_cutoff || "08:00",
          lunch_cutoff: house.settings.lunch_cutoff || "12:00",
          dinner_cutoff: house.settings.dinner_cutoff || "19:00",
        });
      }
    }
  }, [house]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = "House name is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateHouse = () => {
    if (!validateForm()) return;

    updateMember(
      { id, data: formData },
      {
        onSuccess: () => {
          setIsEditDialogOpen(false);
          toast({
            title: "House Updated! 🏠",
            description: "Your house has been successfully updated.",
          });
          refetchHouse();
        },
      }
    );
  };

  const handleInviteMember = () => {
    if (!inviteEmail.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter an email address.",
        variant: "destructive",
      });
      return;
    }

    inviteMember(inviteEmail, {
      onSuccess: () => {
        setIsInviteDialogOpen(false);
        setInviteEmail("");
        refetchHouse();
      },
    });
  };

  const handleToggleAdmin = (memberId, isAdmin) => {
    updateMember(
      { memberId, data: { is_admin: !isAdmin } },
      {
        onSuccess: () => {
          toast({
            title: `Admin ${isAdmin ? "Revoked" : "Granted"}`,
            description: `Admin status has been ${
              isAdmin ? "revoked" : "granted"
            }.`,
          });
          refetchHouse();
        },
      }
    );
  };

  const handleRemoveMember = (memberId) => {
    removeMember(memberId, {
      onSuccess: () => {
        toast({
          title: "Member Removed",
          description: "The member has been removed from the house.",
        });
        refetchHouse();
      },
    });
  };

  const handleUpdateSettings = () => {
    updateSettings(settingsData, {
      onSuccess: () => {
        toast({
          title: "Settings Updated! ⚙️",
          description: "House settings have been updated successfully.",
        });
        refetchHouse();
      },
    });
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

  // Calculate user's position in this house
  const getUserPosition = () => {
    if (!summary.member_balances || summary.member_balances.length === 0) {
      return {
        youSpent: 0,
        youWillReceive: 0,
        youOwe: 0
      };
    }

    // Find current user's balance (placeholder logic)
    const currentUser = summary.member_balances.find(member => 
      member.user_id === 1 // Assuming current user has ID 1
    );

    if (!currentUser) {
      return {
        youSpent: 2100, // Placeholder
        youWillReceive: 900, // Placeholder
        youOwe: 1200 // Placeholder
      };
    }

    const balance = currentUser.balance || 0;
    return {
      youSpent: currentUser.expenses || 0,
      youWillReceive: balance > 0 ? balance : 0,
      youOwe: balance < 0 ? Math.abs(balance) : 0
    };
  };

  const userPosition = getUserPosition();

  const handleRefresh = () => {
    refetchHouse();
    refetchExpenses();
  };

  const handleBack = () => navigate("/houses");
  const handleSwitchHouse = () => navigate("/houses");

  // Demo data for cards (replace with real data as needed)
  const balanceCards = [
    {
      icon: DollarSign,
      title: "Total Balance",
      date: "Aug 18 2018",
      amount: formatCurrency(summary?.total_expenses || 6500),
      color: "text-green-500",
      bgColor: "bg-green-100",
    },
    {
      icon: TrendingUp,
      title: "You Spent in this House",
      date: "Aug 18 2018",
      amount: formatCurrency(userPosition.youSpent),
      color: "text-green-600",
      bgColor: "bg-green-100",
    },
    {
      icon: TrendingDown,
      title: "You Will Receive from Members",
      date: "Aug 18 2018",
      amount: formatCurrency(userPosition.youWillReceive),
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      icon: TrendingDown,
      title: "You Owe to Others",
      date: "Aug 18 2018",
      amount: formatCurrency(userPosition.youOwe),
      color: "text-red-600",
      bgColor: "bg-red-100",
    },
  ];

  const actionCards = [
    {
      icon: Eye,
      title: "See All Transactions",
      description: "View all group expenses and transactions.",
    },
    {
      icon: TrendingDown,
      title: "Your Owe Details",
      description: "See what you owe to others.",
    },
    {
      icon: TrendingUp,
      title: "Your Receive Details",
      description: "See what others owe you.",
    },
    {
      icon: CheckCircle,
      title: "Settle Up",
      description: "Settle balances with group members.",
    },
  ];

  // Demo data for recent expenses and members (replace with real data as needed)
  const recentExpenses = expenses.slice(0, 5).map((expense) => ({
    title: expense.description || "Expense",
    description: expense.paid_by?.name ? `Paid by ${expense.paid_by.name}` : "",
    amount: formatCurrency(expense.amount || 0),
    date: expense.date || "",
  }));

  const members = (summary?.member_balances || []).map((member) => ({
    initials: member.name ? member.name.split(" ").map((n) => n[0]).join("") : "?",
    name: member.name,
    email: member.email,
    amount: formatCurrency(member.balance),
    color: member.balance >= 0 ? "text-green-600" : "text-red-600",
    status: member.balance >= 0 ? "Will receive" : "Owes",
  }));

  return (
    <ResponsiveLayout>
      {/* Header */}
      <header className=" border-b">
        <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm" className="flex items-center space-x-2" onClick={() => navigate("/houses")}> 
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Button>
              <h1 className="text-2xl font-bold text-gray-900">{house?.name || "My House"}</h1>
            </div>
            <div className="flex items-center space-x-3">
              <div className="relative flex items-center">
                <select
                  value={id}
                  onChange={e => navigate(`/houses/${e.target.value}`)}
                  className="border rounded-xl px-3 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-finmate-primary shadow-sm appearance-none transition-colors duration-150 hover:border-finmate-primary focus:border-finmate-primary bg-white"
                  style={{ minWidth: 120 }}
                >
                  {houses.map(h => (
                    <option key={h.id} value={h.id}>{h.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none ml-2" />
              </div>
              <Button variant="ghost" size="sm" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4" />
                <span className="ml-2">Refresh</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Balance Overview */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Total completions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {balanceCards.map((card, index) => (
              <Card key={index} className="hover:shadow transition-shadow p-2">
                <CardHeader className="pb-2 flex flex-col items-center justify-center">
                  <div className={`w-8 h-8 ${card.bgColor} rounded-lg flex items-center justify-center mb-2`}>
                    <card.icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                </CardHeader>
                <CardContent className="pt-0 flex flex-col items-center justify-center">
                  <CardTitle className="text-xs font-medium text-gray-600 mb-0 text-center">
                    {card.title}
                  </CardTitle>
                  <p className={`text-base font-bold ${card.color} mt-1`}>
                    {card.amount}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {actionCards.map((action, index) => (
            <Card key={index} className="cursor-pointer hover:shadow-md transition-shadow border-dashed">
              <CardContent className="p-4 text-center">
                <action.icon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <h3 className="font-medium text-gray-900 mb-1">{action.title}</h3>
                <p className="text-sm text-gray-500">{action.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="flex space-x-8">
            {navigationTabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Content Area - Tabs */}
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Recent Expenses */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Recent Expenses</CardTitle>
                <Button variant="ghost" size="sm" className="flex items-center space-x-1" onClick={() => setActiveTab("expenses")}> 
                  <span>View All</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentExpenses.map((expense, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <Plus className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">{expense.title}</h4>
                          <p className="text-sm text-gray-500">{expense.description}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{expense.amount}</p>
                        <p className="text-sm text-gray-500">{expense.date}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Members Summary */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg">Members Summary</CardTitle>
                <Button variant="ghost" size="sm" className="flex items-center space-x-1" onClick={() => setActiveTab("members")}> 
                  <span>View All</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {members.map((member, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                          {member.initials}
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-900">{member.name}</h4>
                          <p className="text-sm text-gray-500">{member.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${member.color}`}>{member.amount}</p>
                        <p className="text-sm text-gray-500">{member.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "meals" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold">Meal Overview</h2>
              <Button 
                onClick={() => navigate(`/houses/${id}/meal-attendance`)}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                View Full Meal Attendance
              </Button>
            </div>
            <DailyMealCount houseId={id} />
          </div>
        )}

        {activeTab === "expenses" && (
          <div>
            <h2 className="text-xl font-semibold mb-4">All Expenses</h2>
            <div className="space-y-4">
              {expenses.map((expense, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <Plus className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{expense.description || "Expense"}</h4>
                      <p className="text-sm text-gray-500">{expense.paid_by?.name ? `Paid by ${expense.paid_by.name}` : ""}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatCurrency(expense.amount || 0)}</p>
                    <p className="text-sm text-gray-500">{expense.date || ""}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "members" && (
          <div>
            <h2 className="text-xl font-semibold mb-4">All Members</h2>
            <div className="space-y-4">
              {members.map((member, index) => (
                <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                      {member.initials}
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">{member.name}</h4>
                      <p className="text-sm text-gray-500">{member.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold ${member.color}`}>{member.amount}</p>
                    <p className="text-sm text-gray-500">{member.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div>
            <h2 className="text-xl font-semibold mb-4">House Settings</h2>
            {/* Settings form (reuse your previous logic) */}
            <form
              onSubmit={e => {
                e.preventDefault();
                handleUpdateSettings();
              }}
              className="space-y-6 max-w-xl"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="breakfast_factor">Breakfast Factor</label>
                <input
                  id="breakfast_factor"
                  type="number"
                  step="0.1"
                  min="0"
                  value={settingsData.breakfast_factor}
                  onChange={e => setSettingsData({ ...settingsData, breakfast_factor: parseFloat(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="lunch_factor">Lunch Factor</label>
                <input
                  id="lunch_factor"
                  type="number"
                  step="0.1"
                  min="0"
                  value={settingsData.lunch_factor}
                  onChange={e => setSettingsData({ ...settingsData, lunch_factor: parseFloat(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="dinner_factor">Dinner Factor</label>
                <input
                  id="dinner_factor"
                  type="number"
                  step="0.1"
                  min="0"
                  value={settingsData.dinner_factor}
                  onChange={e => setSettingsData({ ...settingsData, dinner_factor: parseFloat(e.target.value) })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="breakfast_cutoff">Breakfast Cutoff</label>
                <input
                  id="breakfast_cutoff"
                  type="time"
                  value={settingsData.breakfast_cutoff}
                  onChange={e => setSettingsData({ ...settingsData, breakfast_cutoff: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="lunch_cutoff">Lunch Cutoff</label>
                <input
                  id="lunch_cutoff"
                  type="time"
                  value={settingsData.lunch_cutoff}
                  onChange={e => setSettingsData({ ...settingsData, lunch_cutoff: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="dinner_cutoff">Dinner Cutoff</label>
                <input
                  id="dinner_cutoff"
                  type="time"
                  value={settingsData.dinner_cutoff}
                  onChange={e => setSettingsData({ ...settingsData, dinner_cutoff: e.target.value })}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <Button type="submit" className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white">
                Save Settings
              </Button>
            </form>
          </div>
        )}
      </div>
    </ResponsiveLayout>
  );
};

export default HouseDetail; 