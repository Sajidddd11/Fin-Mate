import React, { useState, useEffect } from "react";
import { GlassCard } from "@/components/ui/glass-card";
import { Coffee, UtensilsCrossed, Beef, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { format, addDays, subDays, isSameDay } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { mealAttendanceAPI } from "@/services/api";
import { Button } from "@/components/ui/button";

const DailyMealCount = ({ houseId }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [mealCounts, setMealCounts] = useState([]);
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  
  // Get the current month and year
  const year = selectedDate.getFullYear();
  const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
  
  useEffect(() => {
    const fetchMealCounts = async () => {
      if (!houseId) return;
      
      try {
        setIsLoading(true);
        // Get the raw response before it's processed by the API service
        const rawResponse = await mealAttendanceAPI.getRawHouseAttendance(houseId, year, month);
        
        console.log("Raw response for meal counts:", rawResponse);
        
        // Process the data to get daily counts
        const dailyCounts = processDailyMealCounts(rawResponse);
        setMealCounts(dailyCounts);
      } catch (error) {
        console.error("Error fetching meal counts:", error);
        setError("Failed to load meal counts");
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchMealCounts();
  }, [houseId, year, month]);
  
  // Process attendance data to get daily meal counts
  const processDailyMealCounts = (attendanceData) => {
    // Initialize an empty object to store daily counts
    const dailyCounts = {};
    
    console.log("Processing attendance data:", attendanceData);
    
    // If we don't have valid data, create some placeholder data for the last 30 days
    if (!attendanceData || !attendanceData.attendance || !Array.isArray(attendanceData.attendance) || attendanceData.attendance.length === 0) {
      console.log("No valid attendance data, creating placeholder data");
      return createPlaceholderData();
    }
    
    // Each member has their own attendance records
    attendanceData.attendance.forEach(member => {
      if (member.attendance && Array.isArray(member.attendance)) {
        member.attendance.forEach(record => {
          const date = record.meal_date;
          
          // Initialize the date entry if it doesn't exist
          if (!dailyCounts[date]) {
            dailyCounts[date] = {
              date,
              breakfast: 0,
              lunch: 0,
              dinner: 0
            };
          }
          
          // Increment the counts based on attendance
          if (record.breakfast) dailyCounts[date].breakfast++;
          if (record.lunch) dailyCounts[date].lunch++;
          if (record.dinner) dailyCounts[date].dinner++;
        });
      }
    });
    
    console.log("Processed daily counts:", dailyCounts);
    
    // If we still have no data, create placeholder data
    if (Object.keys(dailyCounts).length === 0) {
      console.log("No dates found in attendance data, creating placeholder data");
      return createPlaceholderData();
    }
    
    // Convert the object to an array and sort by date
    return Object.values(dailyCounts)
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  };
  
  // Create placeholder data for the current month
  const createPlaceholderData = () => {
    const placeholderData = [];
    const daysInMonth = new Date(year, parseInt(month), 0).getDate();
    
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, parseInt(month) - 1, i);
      placeholderData.push({
        date: format(date, 'yyyy-MM-dd'),
        breakfast: 0,
        lunch: 0,
        dinner: 0
      });
    }
    return placeholderData;
  };
  
  // Navigate to previous day
  const handlePreviousDay = () => {
    setSelectedDate(prevDate => subDays(prevDate, 1));
  };

  // Navigate to next day
  const handleNextDay = () => {
    setSelectedDate(prevDate => addDays(prevDate, 1));
  };

  // Get the meal count for the selected date
  const getSelectedDayCount = () => {
    if (mealCounts.length === 0) return null;
    
    const formattedSelectedDate = format(selectedDate, 'yyyy-MM-dd');
    const dayCount = mealCounts.find(day => day.date === formattedSelectedDate);
    
    if (dayCount) return dayCount;
    
    // If no data for this day, return zeros
    return {
      date: formattedSelectedDate,
      breakfast: 0,
      lunch: 0,
      dinner: 0
    };
  };
  
  if (error) {
    return (
      <GlassCard className="p-4 dark:bg-zinc-900">
        <div className="text-center text-red-500 dark:text-red-400">{error}</div>
      </GlassCard>
    );
  }
  
  const selectedDayCount = getSelectedDayCount();
  
  return (
    <GlassCard className="p-4 ">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <Calendar className="h-5 w-5 text-gray-500 dark:text-gray-400 mr-2" />
          <h3 className="text-lg font-semibold dark:text-gray-100">Daily Meal Counts</h3>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" onClick={handlePreviousDay} className="dark:text-gray-200 dark:hover:bg-zinc-800">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-medium dark:text-gray-100">
            {format(selectedDate, "EEE, MMM d")}
          </span>
          <Button variant="ghost" size="sm" onClick={handleNextDay} className="dark:text-gray-200 dark:hover:bg-zinc-800">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center py-8">
          <Skeleton className="h-16 w-full dark:bg-zinc-800" />
        </div>
      ) : !selectedDayCount ? (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400">
          No meal attendance data available
        </div>
      ) : (
        <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="flex flex-col items-center">
            <Badge variant="outline" className="flex items-center bg-amber-50 text-amber-700 border-amber-200 text-lg p-2 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-700/60">
              <Coffee className="h-4 w-4 mr-2" />
              {selectedDayCount.breakfast}
            </Badge>
            <span className="text-xs mt-1 text-gray-500 dark:text-gray-400">Breakfast</span>
          </div>
          
          <div className="flex flex-col items-center">
            <Badge variant="outline" className="flex items-center bg-blue-50 text-blue-700 border-blue-200 text-lg p-2 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-700/60">
              <UtensilsCrossed className="h-4 w-4 mr-2" />
              {selectedDayCount.lunch}
            </Badge>
            <span className="text-xs mt-1 text-gray-500 dark:text-gray-400">Lunch</span>
          </div>
          
          <div className="flex flex-col items-center">
            <Badge variant="outline" className="flex items-center bg-red-50 text-red-700 border-red-200 text-lg p-2 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700/60">
              <Beef className="h-4 w-4 mr-2" />
              {selectedDayCount.dinner}
            </Badge>
            <span className="text-xs mt-1 text-gray-500 dark:text-gray-400">Dinner</span>
          </div>
        </div>
      )}
    </GlassCard>
  );
};

export default DailyMealCount; 