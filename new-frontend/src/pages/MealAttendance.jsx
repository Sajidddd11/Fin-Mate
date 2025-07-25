import React, { useState, useEffect, useRef } from "react";
import { ResponsiveLayout } from "@/components/layout/ResponsiveLayout";
import { GlassCard } from "@/components/ui/glass-card";
import {
  ArrowLeft,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Coffee,
  UtensilsCrossed,
  Beef,
  Check,
  X,
  Users,
  Calculator,
  CalendarDays,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useParams } from "react-router-dom";
import { useMealAttendance, useHouseDetails } from "@/hooks/useApi";
import { format, parseISO, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import FormatTaka from "@/components/ui/FormatTaka";

const MealAttendance = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("myAttendance");
  const [currentDate, setCurrentDate] = useState(new Date());
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth() + 1; // JavaScript months are 0-indexed
  
  // Debounce related state
  const pendingUpdatesRef = useRef({});
  const updateTimeoutsRef = useRef({});
  const lockRef = useRef({});

  // Use the hooks
  const { house } = useHouseDetails(id);
  const {
    userAttendance,
    houseAttendance,
    summary,
    isLoading,
    isLoadingSummary,
    updateAttendance,
    bulkUpdateAttendance,
    refetch,
    refetchSummary
  } = useMealAttendance(id, currentYear, currentMonth);

  // Add a useEffect to log the summary data when it changes
  useEffect(() => {
    if (summary) {
      console.log("Summary data in component:", summary);
      if (summary.user_shares) {
        console.log("User shares:", summary.user_shares);
      }
    }
  }, [summary]);

  // Handle month navigation
  const handlePreviousMonth = () => {
    setCurrentDate((prevDate) => subMonths(prevDate, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((prevDate) => addMonths(prevDate, 1));
  };

  // Handle attendance toggle with debouncing and locking
  const handleAttendanceToggle = (date, mealType, isPresent) => {
    // Format date in YYYY-MM-DD format in local timezone
    const formattedDate = format(date, "yyyy-MM-dd");
    const updateKey = `${formattedDate}-${mealType}`;
    
    // If this specific toggle is locked, ignore the request
    if (lockRef.current[updateKey]) {
      console.log(`Toggle ${updateKey} is locked, ignoring request`);
      return;
    }
    
    // Lock this specific toggle to prevent multiple rapid changes
    lockRef.current[updateKey] = true;
    
    // The new state will be the opposite of current state
    const newState = !isPresent;
    const data = { [mealType]: newState };
    
    // Clear any existing timeout for this specific update
    if (updateTimeoutsRef.current[updateKey]) {
      clearTimeout(updateTimeoutsRef.current[updateKey]);
    }
    
    // Store the pending update
    pendingUpdatesRef.current[updateKey] = {
      date: formattedDate,
      data,
      timestamp: Date.now()
    };
    
    // Perform optimistic UI update immediately for better user experience
    const optimisticUpdate = {
      date: formattedDate,
      data,
      optimistic: true // Flag to indicate this is an optimistic update
    };
    updateAttendance(optimisticUpdate);
    
    // Set a new timeout to process this update
    updateTimeoutsRef.current[updateKey] = setTimeout(() => {
      // Get the latest data for this update
      const updateData = pendingUpdatesRef.current[updateKey];
      
      if (updateData) {
        // Call the actual update function with API call
        updateAttendance({
          ...updateData,
          optimistic: false // Flag to indicate this is the real API call
        }).then(() => {
          // Only unlock after the API call completes successfully
          setTimeout(() => {
            lockRef.current[updateKey] = false;
          }, 500); // Keep locked for a bit after success to ensure UI stability
        }).catch(() => {
          // Unlock if there was an error
          lockRef.current[updateKey] = false;
        });
        
        // Clear the pending update
        delete pendingUpdatesRef.current[updateKey];
        delete updateTimeoutsRef.current[updateKey];
      }
    }, 400); // Slightly longer debounce time to ensure UI stability
  };

  // Cleanup timeouts and locks on unmount
  useEffect(() => {
    return () => {
      // Clear all pending timeouts when component unmounts
      Object.values(updateTimeoutsRef.current).forEach(timeout => {
        clearTimeout(timeout);
      });
      // Clear all locks
      lockRef.current = {};
    };
  }, []);

  // Get attendance for a specific date and meal type
  const getAttendance = (date, mealType) => {
    // Format date in YYYY-MM-DD format in local timezone
    const formattedDate = format(date, "yyyy-MM-dd");
    const updateKey = `${formattedDate}-${mealType}`;
    
    // First check if there's a pending update for this specific date and meal type
    if (pendingUpdatesRef.current[updateKey]) {
      // Return the pending state directly
      return pendingUpdatesRef.current[updateKey].data[mealType];
    }
    
    // Use actual data from the hook (which now includes optimistic updates)
    if (Array.isArray(userAttendance)) {
      // First try to find by date field (new format)
      let attendance = userAttendance.find(a => a.date === formattedDate);
      
      // If not found, try to find by meal_date field (old format)
      if (!attendance) {
        attendance = userAttendance.find(a => a.meal_date === formattedDate);
      }
      
      if (attendance) {
        return attendance[mealType] || false;
      }
    }
    
    return false;
  };

  // Generate calendar days for the current month
const generateCalendarDays = () => {
  // Calculate days in month using local timezone to match backend
  const daysInMonth = new Date(currentYear, currentDate.getMonth() + 1, 0).getDate();
  const days = [];
  
  for (let i = 1; i <= daysInMonth; i++) {
    // Create date in local timezone to match how the backend stores dates
    // But ensure the date is created at noon to avoid timezone edge cases
    const date = new Date(currentYear, currentDate.getMonth(), i, 12, 0, 0);
    days.push(date);
  }
  return days;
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

  return (
    <ResponsiveLayout>
      <div className="space-y-6 max-w-full">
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
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white break-words">
              Meal Attendance
            </h1>
            <p className="text-gray-600 dark:text-gray-300 mt-1 break-words">
              {house?.name || "Loading..."} - Track and manage meal attendance
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              disabled={isLoading}
              className="dark:bg-gray-900/60 dark:text-white dark:border-gray-700 dark:hover:bg-gray-800/80"
            >
              {isLoading ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>
          </div>
        </div>

        {/* Month Navigation */}
        <GlassCard variant="premium" className="w-full dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <Button variant="ghost" size="sm" onClick={handlePreviousMonth} className="text-xs sm:text-sm dark:text-gray-300 dark:hover:bg-gray-800">
              <ChevronLeft className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Previous Month</span>
              <span className="sm:hidden">Prev</span>
            </Button>
            <h2 className="text-base sm:text-lg font-semibold dark:text-white">
              {format(currentDate, "MMMM yyyy")}
            </h2>
            <Button variant="ghost" size="sm" onClick={handleNextMonth} className="text-xs sm:text-sm dark:text-gray-300 dark:hover:bg-gray-800">
              <span className="hidden sm:inline">Next Month</span>
              <span className="sm:hidden">Next</span>
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </GlassCard>

        {/* Tabs */}
        <Tabs
          defaultValue="myAttendance"
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-4 w-full"
        >
          <TabsList className="grid grid-cols-3 w-full dark:bg-gray-900/60 dark:border-gray-700">
            <TabsTrigger value="myAttendance" className="flex items-center justify-center dark:data-[state=active]:bg-gray-800 dark:data-[state=active]:text-white dark:text-gray-300">
              <CalendarDays className="h-4 w-4 mr-2 hidden sm:block" />
              <span className="hidden sm:inline">My Attendance</span>
              <span className="sm:hidden">My</span>
            </TabsTrigger>
            <TabsTrigger value="houseAttendance" className="flex items-center justify-center dark:data-[state=active]:bg-gray-800 dark:data-[state=active]:text-white dark:text-gray-300">
              <Users className="h-4 w-4 mr-2 hidden sm:block" />
              <span className="hidden sm:inline">House Attendance</span>
              <span className="sm:hidden">House</span>
            </TabsTrigger>
            <TabsTrigger value="summary" className="flex items-center justify-center dark:data-[state=active]:bg-gray-800 dark:data-[state=active]:text-white dark:text-gray-300">
              <Calculator className="h-4 w-4 mr-2 hidden sm:block" />
              <span className="hidden sm:inline">Summary</span>
              <span className="sm:hidden">Summary</span>
            </TabsTrigger>
          </TabsList>

          {/* My Attendance Tab */}
          <TabsContent value="myAttendance" className="space-y-6">
            <div className="overflow-x-auto w-full">
              <Table className="w-full [&_tr:hover]:bg-gray-50 dark:[&_tr:hover]:bg-gray-800/50">
                <TableHeader>
                  <TableRow className="dark:border-gray-700">
                    <TableHead className="w-auto dark:text-gray-200">Date</TableHead>
                    <TableHead className="w-auto text-center dark:text-gray-200">
                      <div className="flex flex-col items-center">
                        <Coffee className="h-5 w-5 text-amber-500 mb-1" />
                        <span>Breakfast</span>
                      </div>
                    </TableHead>
                    <TableHead className="w-auto text-center dark:text-gray-200">
                      <div className="flex flex-col items-center">
                        <UtensilsCrossed className="h-5 w-5 text-blue-500 mb-1" />
                        <span>Lunch</span>
                      </div>
                    </TableHead>
                    <TableHead className="w-auto text-center dark:text-gray-200">
                      <div className="flex flex-col items-center">
                        <Beef className="h-5 w-5 text-red-500 mb-1" />
                        <span>Dinner</span>
                      </div>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {generateCalendarDays().map((day) => {
                    const isToday = format(day, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
                    const isPast = day < new Date(new Date().setHours(0, 0, 0, 0));
                    
                    return (
                      <TableRow key={day.toString()} className={`${isToday ? "bg-blue-50 dark:bg-blue-900/20" : ""} dark:border-gray-700`}>
                        <TableCell className="font-medium whitespace-nowrap dark:text-gray-200">
                          {format(day, "EEE, MMM d")}
                          {isToday && <Badge className="ml-2 bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200">Today</Badge>}
                        </TableCell>
                        {["breakfast", "lunch", "dinner"].map((meal) => {
                          const isPresent = getAttendance(day, meal);
                          
                          return (
                            <TableCell key={meal} className="text-center">
                              <div className="flex flex-col items-center gap-1">
                                {meal === "breakfast" ? (
                                  <Switch
                                    checked={isPresent}
                                    onCheckedChange={() => handleAttendanceToggle(day, meal, isPresent)}
                                    className="data-[state=checked]:bg-amber-500"
                                  />
                                ) : meal === "lunch" ? (
                                  <Switch
                                    checked={isPresent}
                                    onCheckedChange={() => handleAttendanceToggle(day, meal, isPresent)}
                                    className="data-[state=checked]:bg-blue-500"
                                  />
                                ) : (
                                  <Switch
                                    checked={isPresent}
                                    onCheckedChange={() => handleAttendanceToggle(day, meal, isPresent)}
                                    className="data-[state=checked]:bg-red-500"
                                  />
                                )}
                                <span className={
                                  isPresent 
                                    ? meal === "breakfast" 
                                      ? "text-xs font-medium text-amber-600 dark:text-amber-400"
                                      : meal === "lunch" 
                                        ? "text-xs font-medium text-blue-600 dark:text-blue-400"
                                        : "text-xs font-medium text-red-600 dark:text-red-400"
                                    : "text-xs font-medium text-gray-400 dark:text-gray-500"
                                }>
                                  {isPresent ? "Yes" : "No"}
                                </span>
                              </div>
                            </TableCell>
                          );
                        })}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* House Attendance Tab */}
          <TabsContent value="houseAttendance" className="space-y-6">
            <h3 className="text-lg font-semibold dark:text-white">Member Attendance</h3>
            
            <Table className="w-full [&_tr:hover]:bg-gray-50 dark:[&_tr:hover]:bg-gray-800/50">
              <TableHeader>
                <TableRow className="dark:border-gray-700">
                  <TableHead className="w-auto dark:text-gray-200">Member</TableHead>
                  <TableHead className="w-auto text-center dark:text-gray-200">
                    <div className="flex flex-col items-center">
                      <Coffee className="h-5 w-5 text-amber-500 mb-1" />
                      <span>Breakfast</span>
                    </div>
                  </TableHead>
                  <TableHead className="w-auto text-center dark:text-gray-200">
                    <div className="flex flex-col items-center">
                      <UtensilsCrossed className="h-5 w-5 text-blue-500 mb-1" />
                      <span>Lunch</span>
                    </div>
                  </TableHead>
                  <TableHead className="w-auto text-center dark:text-gray-200">
                    <div className="flex flex-col items-center">
                      <Beef className="h-5 w-5 text-red-500 mb-1" />
                      <span>Dinner</span>
                    </div>
                  </TableHead>
                  <TableHead className="w-auto text-center dark:text-gray-200">Total</TableHead>
                  <TableHead className="w-auto text-right dark:text-gray-200">Meal Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <RefreshCw className="h-8 w-8 animate-spin text-gray-400 mx-auto" />
                    </TableCell>
                  </TableRow>
                ) : !houseAttendance || !Array.isArray(houseAttendance) || houseAttendance.length === 0 ? (
                  <TableRow className="dark:border-gray-700">
                    <TableCell colSpan={6} className="text-center py-8">
                      <Users className="h-16 w-16 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                      <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        No Attendance Data
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400">
                        No attendance records found for this month
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  houseAttendance.map((member) => {
                    // Get user_shares directly from summary
                    const userShares = summary?.user_shares || [];
                    console.log("User shares in component:", userShares);
                    
                    // Find the member's share in the user_shares array
                    console.log("Looking for member:", member.user_id);
                    const memberShare = userShares.find(share => share.user_id === member.user_id);
                    console.log("Found member share:", memberShare);
                    
                    // Get the meal cost from the member share
                    let mealCost = 0;
                    if (memberShare && memberShare.share !== undefined) {
                      // Try to parse the share value as a number
                      mealCost = typeof memberShare.share === 'number' 
                        ? memberShare.share 
                        : parseFloat(memberShare.share) || 0;
                    }
                    console.log(`Meal cost for ${member.name}: ${mealCost}`);
                    
                    return (
                      <TableRow key={member.user_id || `member-${Math.random()}`} className="dark:border-gray-700">
                        <TableCell className="font-medium dark:text-gray-200">
                          <div className="flex items-center space-x-2">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="dark:bg-gray-700 dark:text-gray-200">{getInitials(member.name || "")}</AvatarFallback>
                            </Avatar>
                            <span className="truncate max-w-[100px] sm:max-w-full">{member.name || "Unknown"}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={`${parseInt(member.breakfast_count || 0) > 0 ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700' : 'bg-gray-50 text-gray-500 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600'}`}>
                            {member.breakfast_count || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={`${parseInt(member.lunch_count || 0) > 0 ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700' : 'bg-gray-50 text-gray-500 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600'}`}>
                            {member.lunch_count || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className={`${parseInt(member.dinner_count || 0) > 0 ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700' : 'bg-gray-50 text-gray-500 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-600'}`}>
                            {member.dinner_count || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className={`${parseInt(member.total_count || 0) > 0 ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400'}`}>
                            {member.total_count || 0}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {mealCost > 0 ? (
                            <Badge className="bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300">
                              <FormatTaka amount={mealCost} />
                            </Badge>
                          ) : (
                            <Badge className="bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                              <FormatTaka amount={0} />
                            </Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TabsContent>

          {/* Summary Tab */}
          <TabsContent value="summary" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <GlassCard className="p-6 dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 dark:border-gray-700">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Meals</h3>
                <div className="mt-2 flex items-baseline">
                  <p className="text-2xl font-bold dark:text-white">
                    {isLoading ? "..." : summary?.total_meals || 0}
                  </p>
                  <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">meals</span>
                </div>
                                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-100 dark:bg-amber-900/30 dark:border-amber-700">
                      <Coffee className="h-5 w-5 mx-auto text-amber-500" />
                      <p className="mt-1 text-sm font-medium text-amber-700 dark:text-amber-300">
                        {isLoading ? "..." : summary?.total_breakfast || 0}
                      </p>
                      <p className="text-xs text-amber-600 dark:text-amber-400">Breakfast</p>
                    </div>
                    <div className="p-2 rounded-lg bg-blue-50 border border-blue-100 dark:bg-blue-900/30 dark:border-blue-700">
                      <UtensilsCrossed className="h-5 w-5 mx-auto text-blue-500" />
                      <p className="mt-1 text-sm font-medium text-blue-700 dark:text-blue-300">
                        {isLoading ? "..." : summary?.total_lunch || 0}
                      </p>
                      <p className="text-xs text-blue-600 dark:text-blue-400">Lunch</p>
                    </div>
                    <div className="p-2 rounded-lg bg-red-50 border border-red-100 dark:bg-red-900/30 dark:border-red-700">
                      <Beef className="h-5 w-5 mx-auto text-red-500" />
                      <p className="mt-1 text-sm font-medium text-red-700 dark:text-red-300">
                        {isLoading ? "..." : summary?.total_dinner || 0}
                      </p>
                      <p className="text-xs text-red-600 dark:text-red-400">Dinner</p>
                    </div>
                  </div>
              </GlassCard>

              <GlassCard className="p-6 dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 dark:border-gray-700">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Your Meals</h3>
                <div className="mt-2 flex items-baseline">
                  <p className="text-2xl font-bold dark:text-white">
                    {isLoading ? "..." : summary?.user_total_meals || 0}
                  </p>
                  <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">meals</span>
                </div>
                                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-amber-50 border border-amber-100 dark:bg-amber-900/30 dark:border-amber-700">
                      <Coffee className="h-5 w-5 mx-auto text-amber-500" />
                      <p className="mt-1 text-sm font-medium text-amber-700 dark:text-amber-300">
                        {isLoading ? "..." : summary?.user_breakfast || 0}
                      </p>
                      <p className="text-xs text-amber-600 dark:text-amber-400">Breakfast</p>
                    </div>
                    <div className="p-2 rounded-lg bg-blue-50 border border-blue-100 dark:bg-blue-900/30 dark:border-blue-700">
                      <UtensilsCrossed className="h-5 w-5 mx-auto text-blue-500" />
                      <p className="mt-1 text-sm font-medium text-blue-700 dark:text-blue-300">
                        {isLoading ? "..." : summary?.user_lunch || 0}
                      </p>
                      <p className="text-xs text-blue-600 dark:text-blue-400">Lunch</p>
                    </div>
                    <div className="p-2 rounded-lg bg-red-50 border border-red-100 dark:bg-red-900/30 dark:border-red-700">
                      <Beef className="h-5 w-5 mx-auto text-red-500" />
                      <p className="mt-1 text-sm font-medium text-red-700 dark:text-red-300">
                        {isLoading ? "..." : summary?.user_dinner || 0}
                      </p>
                      <p className="text-xs text-red-600 dark:text-red-400">Dinner</p>
                    </div>
                  </div>
              </GlassCard>

              <GlassCard className="p-6 dark:bg-gradient-to-br dark:from-gray-900/80 dark:to-gray-800/80 dark:border-gray-700">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Meal Cost</h3>
                <div className="mt-2 flex items-baseline">
                  <p className="text-2xl font-bold text-green-700 dark:text-green-400">
                    {isLoading
                      ? "..."
                      : <FormatTaka amount={summary?.total_meal_cost || 0} />}
                  </p>
                  <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">total</span>
                </div>
                                  <div className="mt-4 space-y-3">
                    <div className="p-3 rounded-lg bg-green-50 border border-green-100 dark:bg-green-900/30 dark:border-green-700 flex justify-between items-center">
                      <div className="flex items-center">
                        <User className="h-5 w-5 text-green-600 dark:text-green-400 mr-2" />
                        <p className="text-sm text-green-700 dark:text-green-300">Your Share:</p>
                      </div>
                      <p className="text-sm font-medium text-green-700 dark:text-green-300">
                        {isLoading
                          ? "..."
                          : <FormatTaka amount={summary?.user_meal_cost || 0} />}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 dark:bg-blue-900/30 dark:border-blue-700 flex justify-between items-center">
                      <div className="flex items-center">
                        <Calculator className="h-5 w-5 text-blue-600 dark:text-blue-400 mr-2" />
                        <p className="text-sm text-blue-700 dark:text-blue-300">Per Meal Average:</p>
                      </div>
                      <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
                        {isLoading
                          ? "..."
                          : <FormatTaka amount={summary?.average_meal_cost || 0} />}
                      </p>
                    </div>
                  </div>
              </GlassCard>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ResponsiveLayout>
  );
};

export default MealAttendance;
