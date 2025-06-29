/**
 * Meal Attendance Service
 * Handles all business logic related to meal attendance in the ledger-based system
 */
class MealAttendanceService {
  constructor(supabase) {
    this.supabase = supabase;
  }

  /**
   * Check if a user is a member of a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} - True if user is a member
   */
  async isHouseMember(houseId, userId) {
    try {
      const { data, error } = await this.supabase
        .from('house_members')
        .select('id')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .single();

      return !error && !!data;
    } catch (error) {
      console.error('Error checking house membership:', error);
      return false;
    }
  }

  /**
   * Get meal attendance for a user in a specific month
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {string} year - Year (YYYY)
   * @param {string} month - Month (MM)
   * @returns {Promise<Array>} - List of meal attendance records
   */
  async getUserMealAttendance(houseId, userId, year, month) {
    try {
      // Calculate date range for the month
      const startDate = `${year}-${month}-01`;
      // Calculate the last day of the month correctly
      // For month M, the last day is day 0 of month M+1
      const endDate = new Date(year, parseInt(month) + 1, 0).toISOString().split('T')[0]; // Last day of month
      
      console.log(`Fetching meal attendance for date range: ${startDate} to ${endDate}`);

      const { data, error } = await this.supabase
        .from('meal_attendance')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .gte('meal_date', startDate)
        .lte('meal_date', endDate)
        .order('meal_date', { ascending: true });

      if (error) {
        console.error('Error fetching meal attendance:', error);
        return []; // Return empty array on error
      }

      // Ensure data is an array
      if (!Array.isArray(data)) {
        console.error('Meal attendance data is not an array:', data);
        return []; // Return empty array if not an array
      }

      return data;
    } catch (error) {
      console.error('Error in getUserMealAttendance:', error);
      return []; // Return empty array on any error
    }
  }

  /**
   * Get meal attendance for all users in a house for a specific month
   * @param {string} houseId - House ID
   * @param {string} year - Year (YYYY)
   * @param {string} month - Month (MM)
   * @returns {Promise<Object>} - Meal attendance data grouped by user
   */
  async getHouseMealAttendance(houseId, year, month) {
    try {
      // Calculate date range for the month
      const startDate = `${year}-${month}-01`;
      // Calculate the last day of the month correctly
      // For month M, the last day is day 0 of month M+1
      const endDate = new Date(year, parseInt(month) + 1, 0).toISOString().split('T')[0]; // Last day of month
      
      console.log(`Fetching house meal attendance for date range: ${startDate} to ${endDate}`);

      // Default response structure
      const defaultResponse = {
        month_info: {
          year,
          month,
          month_name: new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'long' }),
          days_in_month: new Date(year, parseInt(month) + 1, 0).getDate()
        },
        meal_factors: { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 },
        attendance: []
      };

      // Get all meal attendance records for the house in the specified month
      const { data: attendance, error: attendanceError } = await this.supabase
        .from('meal_attendance')
        .select('*')
        .eq('house_id', houseId)
        .gte('meal_date', startDate)
        .lte('meal_date', endDate)
        .order('meal_date', { ascending: true });

      if (attendanceError) {
        console.error('Error fetching meal attendance:', attendanceError);
        return defaultResponse;
      }

      // Get house members
      const { data: members, error: membersError } = await this.supabase
        .from('house_members')
        .select('user_id, users(id, name, email)')
        .eq('house_id', houseId);

      if (membersError) {
        console.error('Error fetching house members:', membersError);
        return defaultResponse;
      }

      // Get meal settings
      const { data: settings, error: settingsError } = await this.supabase
        .from('house_settings')
        .select('breakfast_factor, lunch_factor, dinner_factor')
        .eq('house_id', houseId)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
        console.error('Error fetching house settings:', settingsError);
      }

      const mealFactors = settings || { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 };

      // Group attendance by user
      const attendanceByUser = {};
      
      // Ensure members is an array
      const membersList = Array.isArray(members) ? members : [];
      
      // Initialize with all members
      membersList.forEach(member => {
        const userId = member.user_id;
        const userName = member.users?.name || 'Unknown';
        
        attendanceByUser[userId] = {
          user_id: userId,
          name: userName,
          attendance: [],
          summary: {
            breakfast_count: 0,
            lunch_count: 0,
            dinner_count: 0,
            total_meal_units: 0
          }
        };
      });

      // Ensure attendance is an array
      const attendanceList = Array.isArray(attendance) ? attendance : [];
      
      // Fill in attendance data
      attendanceList.forEach(record => {
        const userId = record.user_id;
        
        if (attendanceByUser[userId]) {
          attendanceByUser[userId].attendance.push(record);
          
          // Update summary
          if (record.breakfast) {
            attendanceByUser[userId].summary.breakfast_count++;
            attendanceByUser[userId].summary.total_meal_units += mealFactors.breakfast_factor;
          }
          
          if (record.lunch) {
            attendanceByUser[userId].summary.lunch_count++;
            attendanceByUser[userId].summary.total_meal_units += mealFactors.lunch_factor;
          }
          
          if (record.dinner) {
            attendanceByUser[userId].summary.dinner_count++;
            attendanceByUser[userId].summary.total_meal_units += mealFactors.dinner_factor;
          }
        }
      });

      // Calculate month info
      const daysInMonth = new Date(year, parseInt(month) + 1, 0).getDate();
      const monthName = new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'long' });

      return {
        month_info: {
          year,
          month,
          month_name: monthName,
          days_in_month: daysInMonth
        },
        meal_factors: mealFactors,
        attendance: Object.values(attendanceByUser)
      };
    } catch (error) {
      console.error('Error in getHouseMealAttendance:', error);
      return {
        month_info: {
          year,
          month,
          month_name: new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'long' }),
          days_in_month: new Date(year, parseInt(month) + 1, 0).getDate()
        },
        meal_factors: { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 },
        attendance: []
      };
    }
  }

  /**
   * Update meal attendance for a user
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {string} mealDate - Meal date (YYYY-MM-DD)
   * @param {Object} attendanceData - Attendance data (breakfast, lunch, dinner)
   * @returns {Promise<Object>} - Updated attendance record
   */
  async updateMealAttendance(houseId, userId, mealDate, attendanceData) {
    try {
      const { breakfast, lunch, dinner } = attendanceData;

      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      // Check if record already exists
      const { data: existingRecord, error: checkError } = await this.supabase
        .from('meal_attendance')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('meal_date', mealDate)
        .single();

      if (checkError && checkError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
        throw { status: 500, message: 'Failed to check existing attendance', details: checkError };
      }

      let result;

      // If record exists, update it
      if (existingRecord) {
        const { data, error } = await this.supabase
          .from('meal_attendance')
          .update({
            breakfast: breakfast !== undefined ? breakfast : existingRecord.breakfast,
            lunch: lunch !== undefined ? lunch : existingRecord.lunch,
            dinner: dinner !== undefined ? dinner : existingRecord.dinner
          })
          .eq('id', existingRecord.id)
          .select()
          .single();

        if (error) {
          throw { status: 500, message: 'Failed to update meal attendance', details: error };
        }

        result = data;
      } 
      // Otherwise create a new record
      else {
        const { data, error } = await this.supabase
          .from('meal_attendance')
          .insert([{
            house_id: houseId,
            user_id: userId,
            meal_date: mealDate,
            breakfast: breakfast || false,
            lunch: lunch || false,
            dinner: dinner || false
          }])
          .select()
          .single();

        if (error) {
          throw { status: 500, message: 'Failed to create meal attendance', details: error };
        }

        result = data;
      }

      return result;
    } catch (error) {
      console.error('Error in updateMealAttendance:', error);
      throw error;
    }
  }

  /**
   * Bulk update meal attendance for a user
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {Array} attendanceData - Array of attendance data objects
   * @returns {Promise<Array>} - Array of updated attendance records
   */
  async bulkUpdateMealAttendance(houseId, userId, attendanceData) {
    try {
      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      // Validate input data
      if (!Array.isArray(attendanceData) || attendanceData.length === 0) {
        throw { status: 400, message: 'Invalid attendance data format' };
      }

      // Process each attendance record
      const results = [];

      for (const record of attendanceData) {
        const { meal_date, breakfast, lunch, dinner } = record;
        
        if (!meal_date) {
          throw { status: 400, message: 'Meal date is required for each attendance record' };
        }

        // Update or create the record
        const updatedRecord = await this.updateMealAttendance(
          houseId, 
          userId, 
          meal_date, 
          { breakfast, lunch, dinner }
        );
        
        results.push(updatedRecord);
      }

      return results;
    } catch (error) {
      console.error('Error in bulkUpdateMealAttendance:', error);
      throw error;
    }
  }

  /**
   * Delete meal attendance for a user on a specific date
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {string} mealDate - Meal date (YYYY-MM-DD)
   * @returns {Promise<Object>} - Result
   */
  async deleteMealAttendance(houseId, userId, mealDate) {
    try {
      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      // Delete the record
      const { error } = await this.supabase
        .from('meal_attendance')
        .delete()
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('meal_date', mealDate);

      if (error) {
        throw { status: 500, message: 'Failed to delete meal attendance', details: error };
      }

      return { message: 'Meal attendance deleted successfully' };
    } catch (error) {
      console.error('Error in deleteMealAttendance:', error);
      throw error;
    }
  }

  /**
   * Get meal attendance summary for a house in a specific month
   * @param {string} houseId - House ID
   * @param {string} year - Year (YYYY)
   * @param {string} month - Month (MM)
   * @returns {Promise<Object>} - Meal attendance summary
   */
  async getMealAttendanceSummary(houseId, year, month) {
    try {
      // Default response structure
      const defaultResponse = {
        month_info: {
          year,
          month,
          month_name: new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'long' }),
          days_in_month: new Date(year, parseInt(month) + 1, 0).getDate()
        },
        meal_factors: { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 },
        total_meal_units: 0,
        total_meal_expense: 0,
        cost_per_meal_unit: 0,
        user_shares: []
      };

      // Get house meal attendance
      const attendanceData = await this.getHouseMealAttendance(houseId, year, month);
      
      if (!attendanceData || !Array.isArray(attendanceData.attendance)) {
        console.error('Invalid attendance data:', attendanceData);
        return defaultResponse;
      }
      
      // Calculate total meal units
      const totalMealUnits = attendanceData.attendance.reduce(
        (sum, user) => sum + (user.summary?.total_meal_units || 0), 
        0
      );

      // Get meal expenses for the month
      const startDate = `${year}-${month}-01`;
      // Calculate the last day of the month correctly
      // For month M, the last day is day 0 of month M+1
      const endDate = new Date(year, parseInt(month) + 1, 0).toISOString().split('T')[0]; // Last day of month
      
      console.log(`Fetching meal expenses for date range: ${startDate} to ${endDate}`);

      const { data: expenses, error: expensesError } = await this.supabase
        .from('house_expense_transactions')
        .select('amount, created_by')
        .eq('house_id', houseId)
        .eq('is_meal', true)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate);

      if (expensesError) {
        console.error('Error fetching meal expenses:', expensesError);
        return {
          ...defaultResponse,
          month_info: attendanceData.month_info || defaultResponse.month_info,
          meal_factors: attendanceData.meal_factors || defaultResponse.meal_factors
        };
      }

      // Ensure expenses is an array
      const expensesList = Array.isArray(expenses) ? expenses : [];

      // Calculate total meal expenses
      const totalMealExpense = expensesList.reduce((sum, expense) => sum + parseFloat(expense.amount || 0), 0);
      
      // Calculate cost per meal unit
      const costPerMealUnit = totalMealUnits > 0 ? totalMealExpense / totalMealUnits : 0;

      // Calculate expense by user
      const expenseByUser = {};
      expensesList.forEach(expense => {
        const userId = expense.created_by;
        if (userId) {
          expenseByUser[userId] = (expenseByUser[userId] || 0) + parseFloat(expense.amount || 0);
        }
      });

      // Calculate share for each user
      const userShares = attendanceData.attendance.map(user => {
        const userId = user.user_id;
        const mealUnits = user.summary?.total_meal_units || 0;
        const share = costPerMealUnit * mealUnits;
        const paid = expenseByUser[userId] || 0;
        const balance = paid - share;
        
        // Calculate individual meal costs
        const breakfastCount = user.summary?.breakfast_count || 0;
        const lunchCount = user.summary?.lunch_count || 0;
        const dinnerCount = user.summary?.dinner_count || 0;
        
        const breakfastUnits = breakfastCount * (attendanceData.meal_factors.breakfast_factor || 1.0);
        const lunchUnits = lunchCount * (attendanceData.meal_factors.lunch_factor || 1.0);
        const dinnerUnits = dinnerCount * (attendanceData.meal_factors.dinner_factor || 1.0);
        
        const breakfastCost = parseFloat((costPerMealUnit * breakfastUnits).toFixed(2));
        const lunchCost = parseFloat((costPerMealUnit * lunchUnits).toFixed(2));
        const dinnerCost = parseFloat((costPerMealUnit * dinnerUnits).toFixed(2));
        
        return {
          user_id: userId,
          name: user.name || 'Unknown',
          meal_units: mealUnits,
          share: parseFloat(share.toFixed(2)),
          paid,
          balance: parseFloat(balance.toFixed(2)),
          // Add individual meal counts and costs
          breakfast_count: breakfastCount,
          lunch_count: lunchCount,
          dinner_count: dinnerCount,
          breakfast_cost: breakfastCost,
          lunch_cost: lunchCost,
          dinner_cost: dinnerCost
        };
      });

      // Calculate total meal counts by type
      let totalBreakfast = 0;
      let totalLunch = 0;
      let totalDinner = 0;
      
      attendanceData.attendance.forEach(member => {
        totalBreakfast += member.summary?.breakfast_count || 0;
        totalLunch += member.summary?.lunch_count || 0;
        totalDinner += member.summary?.dinner_count || 0;
      });

      return {
        month_info: attendanceData.month_info,
        meal_factors: attendanceData.meal_factors,
        total_meal_units: parseFloat(totalMealUnits.toFixed(2)),
        total_meal_expense: parseFloat(totalMealExpense.toFixed(2)),
        cost_per_meal_unit: parseFloat(costPerMealUnit.toFixed(2)),
        user_shares: userShares,
        attendance: attendanceData.attendance, // Include the attendance data for the frontend
        total_breakfast: totalBreakfast,
        total_lunch: totalLunch,
        total_dinner: totalDinner
      };
    } catch (error) {
      console.error('Error in getMealAttendanceSummary:', error);
      // Return a valid structure even on error
      return {
        month_info: {
          year,
          month,
          month_name: new Date(year, parseInt(month) - 1).toLocaleString('default', { month: 'long' }),
          days_in_month: new Date(year, parseInt(month) + 1, 0).getDate()
        },
        meal_factors: { breakfast_factor: 1.0, lunch_factor: 1.0, dinner_factor: 1.0 },
        total_meal_units: 0,
        total_meal_expense: 0,
        cost_per_meal_unit: 0,
        user_shares: [],
        attendance: [],
        total_breakfast: 0,
        total_lunch: 0,
        total_dinner: 0
      };
    }
  }
}

module.exports = { MealAttendanceService }; 