const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');

// Get meal attendance for a user in a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { startDate, endDate, userId: queryUserId } = req.query;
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

    // Determine which user's attendance to fetch
    const targetUserId = queryUserId || userId;

    // Build query
    let query = supabase
      .from('meal_attendance')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', targetUserId)
      .order('meal_date', { ascending: false });

    // Add date filters if provided
    if (startDate) {
      query = query.gte('meal_date', startDate);
    }
    if (endDate) {
      query = query.lte('meal_date', endDate);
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

// Get meal attendance for all users in a house on a specific date
router.get('/:houseId/date/:date', auth, async (req, res) => {
  try {
    const { houseId, date } = req.params;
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

    // Get all house members
    const { data: members, error: membersError } = await supabase
      .from('house_members')
      .select('user_id, users:user_id(id, name)')
      .eq('house_id', houseId);

    if (membersError) {
      console.error('Error fetching house members:', membersError);
      return res.status(500).json({ message: 'Failed to fetch house members', error: membersError });
    }

    // Get meal attendance for the date
    const { data: attendance, error: attendanceError } = await supabase
      .from('meal_attendance')
      .select('*')
      .eq('house_id', houseId)
      .eq('meal_date', date);

    if (attendanceError) {
      console.error('Error fetching meal attendance:', attendanceError);
      return res.status(500).json({ message: 'Failed to fetch meal attendance', error: attendanceError });
    }

    // Create a map for quick lookup
    const attendanceMap = {};
    attendance.forEach(record => {
      attendanceMap[record.user_id] = record;
    });

    // Combine member data with attendance
    const result = members.map(member => {
      const attendanceRecord = attendanceMap[member.user_id] || {
        house_id: houseId,
        user_id: member.user_id,
        meal_date: date,
        breakfast: false,
        lunch: false,
        dinner: false
      };

      return {
        user_id: member.user_id,
        name: member.users ? member.users.name : 'Unknown',
        breakfast: attendanceRecord.breakfast,
        lunch: attendanceRecord.lunch,
        dinner: attendanceRecord.dinner,
        record_id: attendanceRecord.id
      };
    });

    res.json(result);
  } catch (error) {
    console.error('Error in get date attendance:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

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
    const mealDate = new Date(meal_date);
    const isToday = mealDate.toDateString() === currentTime.toDateString();

    // Get house settings for cutoff times
    const { data: settings } = await supabase
      .from('house_settings')
      .select('breakfast_cutoff_time, lunch_cutoff_time, dinner_cutoff_time')
      .eq('house_id', houseId)
      .single();

    // Only check cutoff times if it's today and not an admin
    if (isToday && !membership.is_admin) {
      if (settings) {
        const currentHours = currentTime.getHours();
        const currentMinutes = currentTime.getMinutes();
        
        // Parse cutoff times
        const parseTime = (timeStr) => {
          const [hours, minutes] = timeStr.split(':').map(Number);
          return { hours, minutes };
        };

        // Check breakfast cutoff
        if (breakfast !== undefined && breakfast !== existingRecord?.breakfast) {
          const { hours, minutes } = parseTime(settings.breakfast_cutoff_time);
          if (currentHours > hours || (currentHours === hours && currentMinutes > minutes)) {
            return res.status(403).json({ message: 'Breakfast selection cutoff time has passed' });
          }
        }

        // Check lunch cutoff
        if (lunch !== undefined && lunch !== existingRecord?.lunch) {
          const { hours, minutes } = parseTime(settings.lunch_cutoff_time);
          if (currentHours > hours || (currentHours === hours && currentMinutes > minutes)) {
            return res.status(403).json({ message: 'Lunch selection cutoff time has passed' });
          }
        }

        // Check dinner cutoff
        if (dinner !== undefined && dinner !== existingRecord?.dinner) {
          const { hours, minutes } = parseTime(settings.dinner_cutoff_time);
          if (currentHours > hours || (currentHours === hours && currentMinutes > minutes)) {
            return res.status(403).json({ message: 'Dinner selection cutoff time has passed' });
          }
        }
      }
    }

    let result;
    
    if (existingRecord) {
      // Update existing record
      const { data: updated, error: updateError } = await supabase
        .from('meal_attendance')
        .update({
          breakfast: breakfast !== undefined ? breakfast : existingRecord.breakfast,
          lunch: lunch !== undefined ? lunch : existingRecord.lunch,
          dinner: dinner !== undefined ? dinner : existingRecord.dinner,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingRecord.id)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating meal attendance:', updateError);
        return res.status(500).json({ message: 'Failed to update meal attendance', error: updateError });
      }

      result = updated;
    } else {
      // Create new record
      const { data: created, error: createError } = await supabase
        .from('meal_attendance')
        .insert([{
          house_id: houseId,
          user_id: userToUpdate,
          meal_date,
          breakfast: !!breakfast,
          lunch: !!lunch,
          dinner: !!dinner
        }])
        .select()
        .single();

      if (createError) {
        console.error('Error creating meal attendance:', createError);
        return res.status(500).json({ message: 'Failed to create meal attendance', error: createError });
      }

      result = created;
    }

    res.json(result);
  } catch (error) {
    console.error('Error in update meal attendance:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a single meal attendance field for a user
router.put('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { user_id: targetUserId, attendance_date, meal_type, is_present } = req.body;
    const userId = req.user.id;
    
    console.log('Update meal attendance request:', req.body);

    if (!attendance_date || !meal_type) {
      return res.status(400).json({ message: 'Attendance date and meal type are required' });
    }

    if (!['breakfast', 'lunch', 'dinner'].includes(meal_type)) {
      return res.status(400).json({ message: 'Invalid meal type. Must be breakfast, lunch, or dinner' });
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
      .eq('meal_date', attendance_date)
      .single();

    // Check if meal selection is allowed based on cutoff times
    const currentTime = new Date();
    const mealDate = new Date(attendance_date);
    const isToday = mealDate.toDateString() === currentTime.toDateString();

    // Get house settings for cutoff times
    const { data: settings } = await supabase
      .from('house_settings')
      .select('breakfast_cutoff_time, lunch_cutoff_time, dinner_cutoff_time')
      .eq('house_id', houseId)
      .single();

    // Only check cutoff times if it's today and not an admin
    if (isToday && !membership.is_admin && settings) {
      const currentHours = currentTime.getHours();
      const currentMinutes = currentTime.getMinutes();
      
      // Parse cutoff times
      const parseTime = (timeStr) => {
        if (!timeStr) return { hours: 23, minutes: 59 }; // Default if not set
        const [hours, minutes] = timeStr.split(':').map(Number);
        return { hours, minutes };
      };

      // Check appropriate cutoff based on meal type
      let cutoffTime;
      switch (meal_type) {
        case 'breakfast':
          cutoffTime = parseTime(settings.breakfast_cutoff_time);
          break;
        case 'lunch':
          cutoffTime = parseTime(settings.lunch_cutoff_time);
          break;
        case 'dinner':
          cutoffTime = parseTime(settings.dinner_cutoff_time);
          break;
      }

      if (cutoffTime && (currentHours > cutoffTime.hours || (currentHours === cutoffTime.hours && currentMinutes > cutoffTime.minutes))) {
        return res.status(403).json({ message: `${meal_type.charAt(0).toUpperCase() + meal_type.slice(1)} selection cutoff time has passed` });
      }
    }

    let result;
    
    if (existingRecord) {
      // Update existing record with just the specified meal type
      const updateData = {
        updated_at: new Date().toISOString()
      };
      updateData[meal_type] = is_present;
      
      const { data: updated, error: updateError } = await supabase
        .from('meal_attendance')
        .update(updateData)
        .eq('id', existingRecord.id)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating meal attendance:', updateError);
        return res.status(500).json({ message: 'Failed to update meal attendance', error: updateError });
      }

      result = updated;
    } else {
      // Create new record with just the specified meal type
      const newRecord = {
        house_id: houseId,
        user_id: userToUpdate,
        meal_date: attendance_date,
        breakfast: meal_type === 'breakfast' ? is_present : false,
        lunch: meal_type === 'lunch' ? is_present : false,
        dinner: meal_type === 'dinner' ? is_present : false
      };
      
      const { data: created, error: createError } = await supabase
        .from('meal_attendance')
        .insert([newRecord])
        .select()
        .single();

      if (createError) {
        console.error('Error creating meal attendance:', createError);
        return res.status(500).json({ message: 'Failed to create meal attendance', error: createError });
      }

      result = created;
    }

    res.json(result);
  } catch (error) {
    console.error('Error in update single meal attendance:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get meal attendance summary for a house (monthly)
router.get('/:houseId/summary', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { month, year } = req.query;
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

    // Set default to current month if not provided
    const currentDate = new Date();
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1;
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    // Calculate start and end dates for the month
    const startDate = `${targetYear}-${targetMonth.toString().padStart(2, '0')}-01`;
    const endDate = new Date(targetYear, targetMonth, 0).toISOString().split('T')[0];

    // Get house members
    const { data: members, error: membersError } = await supabase
      .from('house_members')
      .select('user_id, users:user_id(name)')
      .eq('house_id', houseId);

    if (membersError) {
      console.error('Error fetching house members:', membersError);
      return res.status(500).json({ message: 'Failed to fetch house members', error: membersError });
    }

    // Get meal attendance for the month
    const { data: attendance, error: attendanceError } = await supabase
      .from('meal_attendance')
      .select('*')
      .eq('house_id', houseId)
      .gte('meal_date', startDate)
      .lte('meal_date', endDate);

    if (attendanceError) {
      console.error('Error fetching meal attendance:', attendanceError);
      return res.status(500).json({ message: 'Failed to fetch meal attendance', error: attendanceError });
    }

    // Get house settings
    const { data: settings } = await supabase
      .from('house_settings')
      .select('*')
      .eq('house_id', houseId)
      .single();

    // Calculate meal factors
    const breakfastFactor = settings ? settings.breakfast_factor : 1.0;
    const lunchFactor = settings ? settings.lunch_factor : 1.0;
    const dinnerFactor = settings ? settings.dinner_factor : 1.0;

    // Calculate summary for each member
    const memberSummaries = {};
    
    members.forEach(member => {
      memberSummaries[member.user_id] = {
        user_id: member.user_id,
        name: member.users ? member.users.name : 'Unknown',
        breakfast_count: 0,
        lunch_count: 0,
        dinner_count: 0,
        total_meal_units: 0
      };
    });

    // Process attendance records
    attendance.forEach(record => {
      const summary = memberSummaries[record.user_id];
      if (summary) {
        if (record.breakfast) {
          summary.breakfast_count++;
          summary.total_meal_units += breakfastFactor;
        }
        if (record.lunch) {
          summary.lunch_count++;
          summary.total_meal_units += lunchFactor;
        }
        if (record.dinner) {
          summary.dinner_count++;
          summary.total_meal_units += dinnerFactor;
        }
      }
    });

    // Convert to array and calculate totals
    const summaryArray = Object.values(memberSummaries);
    const totalBreakfasts = summaryArray.reduce((sum, item) => sum + item.breakfast_count, 0);
    const totalLunches = summaryArray.reduce((sum, item) => sum + item.lunch_count, 0);
    const totalDinners = summaryArray.reduce((sum, item) => sum + item.dinner_count, 0);
    const totalMealUnits = summaryArray.reduce((sum, item) => sum + item.total_meal_units, 0);

    res.json({
      month: targetMonth,
      year: targetYear,
      total_breakfasts: totalBreakfasts,
      total_lunches: totalLunches,
      total_dinners: totalDinners,
      total_meal_units: totalMealUnits,
      breakfast_factor: breakfastFactor,
      lunch_factor: lunchFactor,
      dinner_factor: dinnerFactor,
      member_summaries: summaryArray
    });
  } catch (error) {
    console.error('Error in meal attendance summary:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 