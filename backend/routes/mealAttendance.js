const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');

// Update or create meal attendance for a user
router.post('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { meal_date, breakfast, lunch, dinner, user_id: targetUserId } = req.body;
    const userId = req.user.id;

    if (!meal_date) {
      return res.status(400).json({ message: 'Meal date is required' });
    }

    // Check if user is a member of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('is_admin')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Determine which user's attendance to update
    const userToUpdate = targetUserId || userId;

    // If updating another user's attendance, check if current user is admin
    if (targetUserId && targetUserId !== userId && !membership.is_admin) {
      return res.status(403).json({ message: 'You can only update your own meal attendance' });
    }

    // Check if the target user is a member of the house
    if (targetUserId) {
      const { data: targetMembership, error: targetError } = await supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', targetUserId)
        .single();

      if (targetError || !targetMembership) {
        return res.status(404).json({ message: 'Target user is not a member of this house' });
      }
    }

    // Check if there's an existing record
    const { data: existingRecord } = await supabase
      .from('meal_attendance')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userToUpdate)
      .eq('meal_date', meal_date)
      .single();

    // Check if meal selection is allowed based on cutoff times
    const currentTime = new Date();
    
    // Get house settings for cutoff times
    const { data: settings } = await supabase
      .from('house_settings')
      .select('breakfast_cutoff_time, lunch_cutoff_time, dinner_cutoff_time')
      .eq('house_id', houseId)
      .single();
    
    // Default cutoff times if settings not found
    const breakfastCutoff = settings ? settings.breakfast_cutoff_time : '09:00:00';
    const lunchCutoff = settings ? settings.lunch_cutoff_time : '12:00:00';
    const dinnerCutoff = settings ? settings.dinner_cutoff_time : '18:00:00';
    
    // Convert meal date to Date object
    const mealDate = new Date(meal_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    mealDate.setHours(0, 0, 0, 0);
    
    // Check if meal date is in the past
    if (mealDate < today) {
      // For past dates, allow admin to update any meal
      if (!membership.is_admin) {
        return res.status(403).json({ message: 'Cannot update attendance for past dates' });
      }
    } else if (mealDate.getTime() === today.getTime()) {
      // For today, check cutoff times if not admin
      if (!membership.is_admin) {
        const now = currentTime.getHours() * 60 + currentTime.getMinutes();
        
        // Parse cutoff times
        const [breakfastHour, breakfastMinute] = breakfastCutoff.split(':').map(Number);
        const [lunchHour, lunchMinute] = lunchCutoff.split(':').map(Number);
        const [dinnerHour, dinnerMinute] = dinnerCutoff.split(':').map(Number);
        
        const breakfastCutoffMinutes = breakfastHour * 60 + breakfastMinute;
        const lunchCutoffMinutes = lunchHour * 60 + lunchMinute;
        const dinnerCutoffMinutes = dinnerHour * 60 + dinnerMinute;
        
        // Check if past cutoff times
        if (breakfast !== undefined && now > breakfastCutoffMinutes) {
          return res.status(403).json({ message: 'Past breakfast cutoff time' });
        }
        if (lunch !== undefined && now > lunchCutoffMinutes) {
          return res.status(403).json({ message: 'Past lunch cutoff time' });
        }
        if (dinner !== undefined && now > dinnerCutoffMinutes) {
          return res.status(403).json({ message: 'Past dinner cutoff time' });
        }
      }
    }
    
    let result;
    
    if (existingRecord) {
      // Update existing record
      const updateData = {};
      if (breakfast !== undefined) updateData.breakfast = breakfast;
      if (lunch !== undefined) updateData.lunch = lunch;
      if (dinner !== undefined) updateData.dinner = dinner;
      updateData.updated_at = new Date();
      
      const { data, error } = await supabase
        .from('meal_attendance')
        .update(updateData)
        .eq('id', existingRecord.id)
        .select()
        .single();
        
      if (error) {
        console.error('Error updating meal attendance:', error);
        return res.status(500).json({ message: 'Failed to update meal attendance', error });
      }
      
      result = data;
    } else {
      // Create new record
      const { data, error } = await supabase
        .from('meal_attendance')
        .insert({
          house_id: houseId,
          user_id: userToUpdate,
          meal_date,
          breakfast: breakfast || false,
          lunch: lunch || false,
          dinner: dinner || false
        })
        .select()
        .single();
        
      if (error) {
        console.error('Error creating meal attendance:', error);
        return res.status(500).json({ message: 'Failed to create meal attendance', error });
      }
      
      result = data;
    }
    
    // After updating meal attendance, trigger balance recalculation
    try {
      // Get all approved meal expenses for the current month
      const mealMonth = new Date(meal_date);
      const startDate = new Date(mealMonth.getFullYear(), mealMonth.getMonth(), 1).toISOString().split('T')[0];
      const endDate = new Date(mealMonth.getFullYear(), mealMonth.getMonth() + 1, 0).toISOString().split('T')[0];
      
      console.log(`Checking for meal expenses in date range: ${startDate} to ${endDate}`);
      
      const { data: mealExpenses } = await supabase
        .from('house_expenses')
        .select('*')
        .eq('house_id', houseId)
        .eq('is_meal', true)
        .eq('is_approved', true)
        .gte('expense_date', startDate)
        .lte('expense_date', endDate);
      
      // If there are approved meal expenses for this month, recalculate balances
      if (mealExpenses && mealExpenses.length > 0) {
        console.log(`Found ${mealExpenses.length} meal expenses for this month. Triggering balance recalculation.`);
        
        // Import the recalculateHouseBalances function
        const { recalculateHouseBalances } = require('./balanceTransactions');
        
        // Recalculate balances for the house
        await recalculateHouseBalances(houseId);
        
        console.log('Balance recalculation completed after meal attendance update');
      } else {
        console.log('No approved meal expenses found for this month. Skipping balance recalculation.');
      }
    } catch (recalcError) {
      console.error('Error recalculating balances after meal attendance update:', recalcError);
      // Don't fail the request if recalculation fails
    }
    
    res.status(existingRecord ? 200 : 201).json(result);
  } catch (error) {
    console.error('Error in update meal attendance:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get meal attendance for a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { start_date, end_date, user_id: targetUserId } = req.query;
    const userId = req.user.id;

    // Check if user is a member of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Build query
    let query = supabase
      .from('meal_attendance')
      .select(`
        *,
        users:user_id(id, name, email)
      `)
      .eq('house_id', houseId)
      .order('meal_date', { ascending: false });

    // Filter by date range if provided
    if (start_date) {
      query = query.gte('meal_date', start_date);
    }
    
    if (end_date) {
      query = query.lte('meal_date', end_date);
    }

    // Filter by user if provided
    if (targetUserId) {
      query = query.eq('user_id', targetUserId);
    }

    // Execute query
    const { data: attendance, error: attendanceError } = await query;

    if (attendanceError) {
      console.error('Error fetching meal attendance:', attendanceError);
      return res.status(500).json({ message: 'Failed to fetch meal attendance', error: attendanceError });
    }

    res.json(attendance);
  } catch (error) {
    console.error('Error in get meal attendance:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 