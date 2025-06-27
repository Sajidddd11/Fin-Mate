const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { MealAttendanceService } = require('../services/mealAttendanceService');

// Initialize service
const mealAttendanceService = new MealAttendanceService(supabase);

// Get meal attendance for a user in a specific month
router.get('/:houseId/user/:year/:month', auth, async (req, res) => {
  try {
    const { houseId, year, month } = req.params;
    const userId = req.user.id;

    console.log(`[GET /meal-attendance/${houseId}/user/${year}/${month}] Request received from user ${userId}`);

    const attendance = await mealAttendanceService.getUserMealAttendance(houseId, userId, year, month);
    
    // Ensure attendance is an array
    if (!Array.isArray(attendance)) {
      console.error(`[GET /meal-attendance/${houseId}/user/${year}/${month}] Attendance is not an array:`, attendance);
      return res.json([]);  // Return empty array if not an array
    }
    
    console.log(`[GET /meal-attendance/${houseId}/user/${year}/${month}] Retrieved ${attendance.length} attendance records`);
    res.json(attendance);
  } catch (error) {
    console.error(`[GET /meal-attendance/${houseId}/user/${year}/${month}] Error:`, error);
    // Return empty array on error instead of error response
    res.json([]);
  }
});

// Get meal attendance for all users in a house for a specific month
router.get('/:houseId/:year/:month', auth, async (req, res) => {
  try {
    const { houseId, year, month } = req.params;
    const userId = req.user.id;

    console.log(`[GET /meal-attendance/${houseId}/${year}/${month}] Request received from user ${userId}`);

    // Check if user is a member of this house
    const isMember = await mealAttendanceService.isHouseMember(houseId, userId);
    if (!isMember) {
      console.log(`[GET /meal-attendance/${houseId}/${year}/${month}] Access denied for user ${userId} - not a member`);
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    const attendance = await mealAttendanceService.getHouseMealAttendance(houseId, year, month);
    
    // Ensure attendance has valid structure
    if (!attendance || typeof attendance !== 'object') {
      console.error(`[GET /meal-attendance/${houseId}/${year}/${month}] Invalid attendance:`, attendance);
      return res.json({ attendance: [] });
    }
    
    // Ensure attendance.attendance is an array
    if (!Array.isArray(attendance.attendance)) {
      console.error(`[GET /meal-attendance/${houseId}/${year}/${month}] attendance.attendance is not an array:`, attendance.attendance);
      attendance.attendance = [];
    }
    
    console.log(`[GET /meal-attendance/${houseId}/${year}/${month}] Retrieved attendance for ${attendance.attendance?.length || 0} members`);
    res.json(attendance);
  } catch (error) {
    console.error(`[GET /meal-attendance/${houseId}/${year}/${month}] Error:`, error);
    // Return valid object with empty array on error
    res.json({ attendance: [] });
  }
});

// Update meal attendance for a user on a specific date
router.post('/:houseId/:date', auth, async (req, res) => {
  try {
    const { houseId, date } = req.params;
    const userId = req.user.id;
    const attendanceData = req.body;

    const result = await mealAttendanceService.updateMealAttendance(
      houseId, 
      userId, 
      date, 
      attendanceData
    );
    
    res.json(result);
  } catch (error) {
    console.error('Error updating meal attendance:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Bulk update meal attendance for a user
router.post('/:houseId/bulk', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const attendanceData = req.body;

    const results = await mealAttendanceService.bulkUpdateMealAttendance(
      houseId, 
      userId, 
      attendanceData
    );
    
    res.json(results);
  } catch (error) {
    console.error('Error bulk updating meal attendance:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Delete meal attendance for a user on a specific date
router.delete('/:houseId/:date', auth, async (req, res) => {
  try {
    const { houseId, date } = req.params;
    const userId = req.user.id;

    const result = await mealAttendanceService.deleteMealAttendance(houseId, date, userId);
    res.json(result);
  } catch (error) {
    console.error('Error deleting meal attendance:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Get meal attendance summary for a house in a specific month
router.get('/:houseId/:year/:month/summary', auth, async (req, res) => {
  try {
    const { houseId, year, month } = req.params;
    const userId = req.user.id;

    console.log(`[GET /meal-attendance/${houseId}/${year}/${month}/summary] Request received from user ${userId}`);

    // Check if user is a member of this house
    const isMember = await mealAttendanceService.isHouseMember(houseId, userId);
    if (!isMember) {
      console.log(`[GET /meal-attendance/${houseId}/${year}/${month}/summary] Access denied for user ${userId} - not a member`);
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    const summary = await mealAttendanceService.getMealAttendanceSummary(houseId, year, month);
    
    // Ensure summary has valid structure
    if (!summary || typeof summary !== 'object') {
      console.error(`[GET /meal-attendance/${houseId}/${year}/${month}/summary] Invalid summary:`, summary);
      return res.json({
        total_meal_expense: 0,
        total_meal_units: 0,
        cost_per_meal_unit: 0,
        user_shares: []
      });
    }
    
    // Ensure user_shares is an array
    if (!Array.isArray(summary.user_shares)) {
      console.error(`[GET /meal-attendance/${houseId}/${year}/${month}/summary] user_shares is not an array:`, summary.user_shares);
      summary.user_shares = [];
    }
    
    console.log(`[GET /meal-attendance/${houseId}/${year}/${month}/summary] Summary retrieved successfully`);
    res.json(summary);
  } catch (error) {
    console.error(`[GET /meal-attendance/${houseId}/${year}/${month}/summary] Error:`, error);
    // Return valid summary object with empty arrays on error
    res.json({
      total_meal_expense: 0,
      total_meal_units: 0,
      cost_per_meal_unit: 0,
      user_shares: [],
      error_message: error.message || 'An error occurred while fetching summary data'
    });
  }
});

module.exports = router; 