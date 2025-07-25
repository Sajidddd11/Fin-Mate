import React, { useState, useEffect } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import {
  ArrowLeft,
  Edit,
  Users,
  Settings,
  Utensils,
  Receipt,
  CreditCard,
  UserPlus,
  RefreshCw,
  Trash2,
  Shield,
  ShieldOff,
  Clock,
  Home,
  HomeIcon,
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
import { useHouseDetails, useHouseExpenses } from "@/hooks/useApi";
import { useHouses } from "@/hooks/useApi";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { format } from "date-fns";
import DailyMealCount from "@/components/dashboard/DailyMealCount";
import FormatTaka from "@/components/ui/FormatTaka";
import SummaryCard from "@/components/ui/SummaryCard";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const HouseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { houses, isLoading: housesLoading } = useHouses();
  const [activeTab, setActiveTab] = useState("members");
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
    breakfast_cutoff_time: "08:00",
    lunch_cutoff_time: "12:00",
    dinner_cutoff_time: "19:00",
  });
  const [errors, setErrors] = useState({});

  // Use the house details hook
  const {
    house,
    isLoading,
    inviteMember,
    updateMember,
    removeMember,
    updateSettings,
    refetch,
  } = useHouseDetails(id);

  // Use the house expenses hook
  const { expenses, isLoading: expensesLoading } = useHouseExpenses(id);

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
          breakfast_cutoff_time: house.settings.breakfast_cutoff_time || "08:00",
          lunch_cutoff_time: house.settings.lunch_cutoff_time || "12:00",
          dinner_cutoff_time: house.settings.dinner_cutoff_time || "19:00",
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
          refetch();
        },
      },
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
        refetch();
      },
    });
  };

  const handleToggleAdmin = (memberId, isAdmin) => {
    // Check if trying to revoke admin status
    if (isAdmin) {
      // Count number of admins
      const adminCount =
        house?.members?.filter((member) => member.is_admin).length || 0;

      // Don't allow revoking if this is the last admin
      if (adminCount <= 1) {
        toast({
          title: "Cannot Revoke Admin",
          description: "There must be at least one admin in the house.",
          variant: "destructive",
        });
        return;
      }
    }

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
          refetch();
        },
      },
    );
  };

  const handleRemoveMember = (memberId) => {
    removeMember(memberId, {
      onSuccess: () => {
        toast({
          title: "Member Removed",
          description: "The member has been removed from the house.",
        });
        refetch();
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
        refetch();
      },
    });
  };

  // Get initials from name
  const getInitials = (name) => {
    if (!name || typeof name !== "string") return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase();
  };

  // Determine if the current user is an admin in this house
  const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
  const isCurrentUserAdmin = house?.members?.some(
    (member) => member.user_id === currentUser.id && member.is_admin,
  );

  return (
    <ResponsiveLayout>
      <div className="space-y-6 max-w-full">
        {/* Back Button and House Switcher */}
        <div className="flex justify-between items-center mb-4 gap-2">
          <Button variant="ghost" size="sm" onClick={() => navigate("/houses")}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Houses
          </Button>
          {/* House Switcher Dropdown */}

          <div className="ml-2 min-w-[140px] flex items-center gap-2">
            <Select
              value={id}
              onValueChange={(value) => navigate(`/houses/${value}`)}
              disabled={housesLoading}
            >
              <SelectTrigger className="w-full bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-700 rounded-xl px-4 py-3 text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2 shadow-md hover:bg-zinc-100 dark:hover:bg-zinc-800/90 focus:ring-2 focus:ring-finmate-primary transition">
                <Home className="h-5 w-5 text-finmate-primary mr-1" />
                <span className="truncate">
                  {houses.find((house) => house.id === id)?.name ||
                    "Select House"}
                </span>
              </SelectTrigger>
              <SelectContent className="bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-lg">
                {houses.map((house) => (
                  <SelectItem
                    key={house.id}
                    value={house.id}
                    className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800/80 focus:bg-zinc-100 dark:focus:bg-zinc-800/80 rounded-lg transition"
                  >
                    <Home className="h-4 w-4 text-finmate-primary mr-1" />
                    <span className="truncate">{house.name}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* House Header */}
        <GlassCard className="w-full border border-gray-800 dark:border-gray-800 hover:border-gray-700 dark:hover:border-gray-700 transition-colors">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="max-w-full overflow-hidden flex items-center">
              <Home className="inline-block h-6 w-6 text-finmate-primary mr-2" />
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-gray-100 break-words">
                {isLoading ? "Loading..." : house?.name}
              </h1>
            </div>
            {house?.address && (
              <p className="text-gray-600 dark:text-gray-400 mt-1 break-words">
                {house.address}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isLoading}
                className="border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
              >
                {isLoading ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" />
                )}
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsEditDialogOpen(true)}
                className="border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit House
              </Button>
            </div>
          </div>
        </GlassCard>

        {/* Expense Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <SummaryCard
            title="Total Expenses"
            icon={Receipt}
            iconColor="text-blue-500 dark:text-blue-400 bg-blue-600 dark:bg-blue-900"
            value={
              <FormatTaka
                amount={expenses.reduce(
                  (total, expense) => total + parseFloat(expense.amount || 0),
                  0,
                )}
              />
            }
            change={"+5.2%"}
            changeText="from last month"
            changeType="positive"
          />
          <SummaryCard
            title="Meal Expenses"
            icon={Utensils}
            iconColor="text-green-500 dark:text-green-400 bg-green-600 dark:bg-green-900"
            value={
              <FormatTaka
                amount={expenses
                  .filter((e) => e.is_meal)
                  .reduce(
                    (total, expense) => total + parseFloat(expense.amount || 0),
                    0,
                  )}
              />
            }
            change={"+2.1%"}
            changeText="from last month"
            changeType="positive"
          />
          <SummaryCard
            title="Non-Meal Expenses"
            icon={CreditCard}
            iconColor="text-red-500 dark:text-red-400 bg-red-600 dark:bg-red-900"
            value={
              <FormatTaka
                amount={expenses
                  .filter((e) => !e.is_meal)
                  .reduce(
                    (total, expense) => total + parseFloat(expense.amount || 0),
                    0,
                  )}
              />
            }
            change={"-1.3%"}
            changeText="from last month"
            changeType="negative"
          />
        </div>

        {/* Daily Meal Counts - Outside of tabs */}
        <DailyMealCount houseId={id} />

        {/* Navigation Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 dark:bg-gray-900 dark:border-gray-700">
            <TabsTrigger value="members" className="flex items-center">
              <Users className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Members</span>
              <span className="sm:hidden">Members</span>
            </TabsTrigger>
            <TabsTrigger value="features" className="flex items-center">
              <Utensils className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Features</span>
              <span className="sm:hidden">Features</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center">
              <Settings className="h-4 w-4 mr-2" />
              <span className="hidden sm:inline">Settings</span>
              <span className="sm:hidden">Settings</span>
            </TabsTrigger>
          </TabsList>

          {/* Members Tab */}
          <TabsContent value="members" className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl font-semibold dark:text-gray-100">
                House Members
              </h2>
              <Button
                onClick={() => setIsInviteDialogOpen(true)}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Invite Member
              </Button>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
              </div>
            ) : house?.members?.length === 0 ? (
              <GlassCard className="p-12 text-center border border-transparent hover:border-gray-300 transition dark:border-gray-800 dark:hover:border-gray-600">
                <Users className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-100 mb-2">
                  No Members Yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                  Invite members to join your house
                </p>
                <Button
                  onClick={() => setIsInviteDialogOpen(true)}
                  className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  Invite Member
                </Button>
              </GlassCard>
            ) : (
              <div className="space-y-4 w-full overflow-visible">
                {house.members.map((member) => (
                  <GlassCard
                    key={member.id}
                    className="w-full border border-gray-800 dark:border-gray-800 hover:scale-[1.00] transition-transform"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center space-x-4">
                        <Avatar>
                          <AvatarFallback>
                            {getInitials(member.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="max-w-full overflow-hidden">
                          <h3 className="font-medium flex items-center gap-2 break-words dark:text-gray-100">
                            {member.name}
                            {member.is_admin && (
                              <Badge className="bg-blue-100 text-xs text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-700">
                                <Shield className="h-3 w-3 mr-1" />
                                Admin
                              </Badge>
                            )}
                          </h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400 break-words">
                            {member.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2 sm:mt-0 sm:flex-row flex-col-reverse sm:justify-end w-full sm:w-auto">
                        {member.joined_at && (
                          <Badge variant="outline" className="hidden sm:flex">
                            <Clock className="h-3 w-3 mr-1" />
                            Joined{" "}
                            {format(new Date(member.joined_at), "MMM d, yyyy")}
                          </Badge>
                        )}
                        <div className="flex items-center space-x-2">
                          {isCurrentUserAdmin && (
                            <>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className={`rounded-xl bg-gray-100 dark:bg-zinc-900 border flex items-center gap-2 ${
                                        member.is_admin
                                          ? "border-red-500/40 hover:border-red-500/80 focus:border-red-500/80"
                                          : "border-blue-500/40 hover:border-blue-500/80 focus:border-blue-500/80"
                                      } sm:p-0 sm:w-12 sm:h-12 p-3 w-full h-auto justify-start sm:justify-center`}
                                      onClick={() =>
                                        handleToggleAdmin(
                                          member.id,
                                          member.is_admin,
                                        )
                                      }
                                    >
                                      {member.is_admin ? (
                                        <ShieldOff className="h-6 w-6 text-red-400 flex-shrink-0" />
                                      ) : (
                                        <Shield className="h-6 w-6 text-blue-400 flex-shrink-0" />
                                      )}
                                      <span className="sm:hidden">
                                        {member.is_admin
                                          ? "Revoke Admin"
                                          : "Make Admin"}
                                      </span>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="down"
                                    sideOffset={-48}
                                    align="start"
                                    alignOffset={-8}
                                    className="text-[10px] z-[10] pointer-events-auto flex w-24 items-center justify-center text-center"
                                  >
                                    {member.is_admin ? (
                                      <>Revoke Admin</>
                                    ) : (
                                      <>Make Admin</>
                                    )}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              <TooltipProvider className="overflow-visible">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className={`rounded-xl bg-gray-100 dark:bg-zinc-900 border flex items-center gap-2 border-red-500/40 hover:border-red-500/80 focus:border-red-500/80 sm:p-0 sm:w-12 sm:h-12 p-3 w-full h-auto justify-start sm:justify-center`}
                                      onClick={() =>
                                        handleRemoveMember(member.id)
                                      }
                                    >
                                      <Trash2 className="h-6 w-6 text-red-400" />
                                      <div className="sm:hidden">Remove Member</div>
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent
                                    side="down"
                                    sideOffset={-48}
                                    align="start"
                                    alignOffset={-8}
                                    className="text-[10px] z-[10] pointer-events-auto flex w-28 items-center justify-center text-center"
                                  >
                                    Remove Member
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Features Tab */}
          <TabsContent value="features" className="space-y-6">
            <h2 className="text-xl font-semibold dark:text-gray-100">
              House Features
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
              <GlassCard
                className="hover:shadow-lg cursor-pointer border border-transparent hover:border-gray-300 dark:hover:border-gray-600 transition border-zinc-200 dark:border-gray-800"
                onClick={() => navigate(`/houses/${id}/expenses`)}
              >
                <Receipt className="h-8 w-8 text-finmate-primary mb-4" />
                <h3 className="text-lg font-semibold dark:text-gray-100">
                  House Expenses
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Track and manage shared expenses
                </p>
                <Button
                  className="mt-4 w-full border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
                  variant="outline"
                >
                  View Expenses
                </Button>
              </GlassCard>

              <GlassCard
                className="hover:shadow-lg transition-shadow cursor-pointer border border-transparent hover:border-gray-300 dark:hover:border-gray-600 transition border-zinc-200 dark:border-gray-800"
                onClick={() => navigate(`/houses/${id}/meal-attendance`)}
              >
                <Utensils className="h-8 w-8 text-finmate-primary mb-4" />
                <h3 className="text-lg font-semibold">Meal Attendance</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Track meal attendance for cost sharing
                </p>
                <Button
                  className="mt-4 w-full border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
                  variant="outline"
                >
                  Manage Attendance
                </Button>
              </GlassCard>

              <GlassCard
                className="hover:shadow-lg  cursor-pointer border border-transparent hover:border-gray-300 dark:hover:border-gray-600 transition border-zinc-200 dark:border-gray-800"
                onClick={() => navigate(`/houses/${id}/balance`)}
              >
                <CreditCard className="h-8 w-8 text-finmate-primary mb-4" />
                <h3 className="text-lg font-semibold">Balance & Settlements</h3>
                <p className="text-sm text-gray-500 mt-1">
                  View balances and settle expenses
                </p>
                <Button
                  className="mt-4 w-full border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
                  variant="outline"
                >
                  View Balance
                </Button>
              </GlassCard>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <h2 className="text-xl font-semibold dark:text-gray-100">
              House Settings
            </h2>

            <GlassCard className="space-y-6 w-full border border-transparent hover:border-gray-300 transition dark:border-gray-800 dark:hover:border-gray-600">
              <div>
                <h3 className="text-lg font-medium mb-4 dark:text-gray-100">
                  Meal Factors
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Set the relative cost factor for different meals
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="breakfast_factor">Breakfast Factor</Label>
                    <Input
                      id="breakfast_factor"
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsData.breakfast_factor}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          breakfast_factor: parseFloat(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lunch_factor">Lunch Factor</Label>
                    <Input
                      id="lunch_factor"
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsData.lunch_factor}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          lunch_factor: parseFloat(e.target.value),
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dinner_factor">Dinner Factor</Label>
                    <Input
                      id="dinner_factor"
                      type="number"
                      step="0.1"
                      min="0"
                      value={settingsData.dinner_factor}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          dinner_factor: parseFloat(e.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="text-lg font-medium mb-4 dark:text-gray-100">
                  Meal Cutoff Times
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                  Set cutoff times for marking meal attendance
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="breakfast_cutoff_time">Breakfast Cutoff</Label>
                    <Input
                      id="breakfast_cutoff_time"
                      type="time"
                      value={settingsData.breakfast_cutoff_time}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          breakfast_cutoff_time: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="lunch_cutoff_time">Lunch Cutoff</Label>
                    <Input
                      id="lunch_cutoff_time"
                      type="time"
                      value={settingsData.lunch_cutoff_time}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          lunch_cutoff_time: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="dinner_cutoff_time">Dinner Cutoff</Label>
                    <Input
                      id="dinner_cutoff_time"
                      type="time"
                      value={settingsData.dinner_cutoff_time}
                      onChange={(e) =>
                        setSettingsData({
                          ...settingsData,
                          dinner_cutoff_time: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={handleUpdateSettings}
                  className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
                >
                  Save Settings
                </Button>
              </div>
            </GlassCard>

            <GlassCard className="p-6 border-red-100 w-full border border-transparent hover:border-gray-300 transition dark:border-gray-800 dark:hover:border-gray-600">
              <h3 className="text-lg font-medium text-red-600 mb-2">
                Danger Zone
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                These actions cannot be undone
              </p>

              <Button
                variant="destructive"
                onClick={() => setIsDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete House
              </Button>
            </GlassCard>
          </TabsContent>
        </Tabs>

        {/* Invite Member Dialog */}
        <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invite Member</DialogTitle>
              <DialogDescription>
                Enter the email address of the person you want to invite to your
                house
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  placeholder="Enter email address"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsInviteDialogOpen(false);
                  setInviteEmail("");
                }}
                className="border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
              >
                Cancel
              </Button>
              <Button
                onClick={handleInviteMember}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Send Invitation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit House Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit House</DialogTitle>
              <DialogDescription>
                Update your house information
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">House Name *</Label>
                <Input
                  id="name"
                  placeholder="Enter house name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className={errors.name ? "border-red-500" : ""}
                />
                {errors.name && (
                  <p className="text-sm text-red-500">{errors.name}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address (Optional)</Label>
                <Input
                  id="address"
                  placeholder="Enter house address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false);
                  if (house) {
                    setFormData({
                      name: house.name || "",
                      address: house.address || "",
                    });
                  }
                }}
                className="border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpdateHouse}
                className="bg-gradient-to-r from-finmate-primary to-finmate-secondary text-white"
              >
                <Edit className="h-4 w-4 mr-2" />
                Update House
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Delete House Dialog */}
        <AlertDialog
          open={isDeleteDialogOpen}
          onOpenChange={setIsDeleteDialogOpen}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete your
                house and all associated data including expenses, meal
                attendance, and balance transactions.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                className="border-zinc-300 text-gray-900 dark:border-gray-600 dark:text-white"
              >
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600 hover:bg-red-700"
                onClick={() => {
                  // Handle delete house
                  navigate("/houses");
                }}
              >
                Delete House
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </ResponsiveLayout>
  );
};

export default HouseDetail;
