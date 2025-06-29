const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { MealAttendanceService } = require('../services/mealAttendanceService');

// Initialize service
const mealAttendanceService = new MealAttendanceService(supabase);

/**
 * @swagger
 * components:
 *   schemas:
 *     MealAttendance:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The attendance record ID
 *         house_id:
 *           type: string
 *           format: uuid
 *           description: The house ID
 *         user_id:
 *           type: string
 *           format: uuid
 *           description: The user ID
 *         meal_date:
 *           type: string
 *           format: date
 *           description: Date of the meal
 *         breakfast:
 *           type: boolean
 *           description: Whether the user attended breakfast
 *         lunch:
 *           type: boolean
 *           description: Whether the user attended lunch
 *         dinner:
 *           type: boolean
 *           description: Whether the user attended dinner
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 *     MealAttendanceSummary:
 *       type: object
 *       properties:
 *         total_meal_expense:
 *           type: number
 *           format: float
 *           description: Total meal expenses for the period
 *         total_meal_units:
 *           type: number
 *           format: float
 *           description: Total meal units consumed
 *         cost_per_meal_unit:
 *           type: number
 *           format: float
 *           description: Cost per meal unit
 *         user_shares:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               user_id:
 *                 type: string
 *                 format: uuid
 *               name:
 *                 type: string
 *               meal_units:
 *                 type: number
 *                 format: float
 *               share:
 *                 type: number
 *                 format: float
 */

/**
 * @swagger
 * /meal-attendance/{houseId}/user/{year}/{month}:
 *   get:
 *     summary: Get meal attendance for a user in a specific month
 *     tags: [MealAttendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *         description: Year
 *       - in: path
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month number (1-12)
 *     responses:
 *       200:
 *         description: List of user's meal attendance records for the month
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/MealAttendance'
 *       401:
 *         description: Unauthorized
 */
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

/**
 * @swagger
 * /meal-attendance/{houseId}/{year}/{month}:
 *   get:
 *     summary: Get meal attendance for all users in a house for a specific month
 *     tags: [MealAttendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *         description: Year
 *       - in: path
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month number (1-12)
 *     responses:
 *       200:
 *         description: House meal attendance records for the month
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 attendance:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MealAttendance'
 *                 members:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user_id:
 *                         type: string
 *                         format: uuid
 *                       name:
 *                         type: string
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 */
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

/**
 * @swagger
 * /meal-attendance/{houseId}/{date}:
 *   post:
 *     summary: Update meal attendance for a user on a specific date
 *     tags: [MealAttendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Date in YYYY-MM-DD format
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               breakfast:
 *                 type: boolean
 *                 description: Whether the user attended breakfast
 *               lunch:
 *                 type: boolean
 *                 description: Whether the user attended lunch
 *               dinner:
 *                 type: boolean
 *                 description: Whether the user attended dinner
 *     responses:
 *       200:
 *         description: Attendance updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MealAttendance'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /meal-attendance/{houseId}/bulk:
 *   post:
 *     summary: Bulk update meal attendance for a user
 *     tags: [MealAttendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: array
 *             items:
 *               type: object
 *               required:
 *                 - date
 *               properties:
 *                 date:
 *                   type: string
 *                   format: date
 *                   description: Date in YYYY-MM-DD format
 *                 breakfast:
 *                   type: boolean
 *                   description: Whether the user attended breakfast
 *                 lunch:
 *                   type: boolean
 *                   description: Whether the user attended lunch
 *                 dinner:
 *                   type: boolean
 *                   description: Whether the user attended dinner
 *     responses:
 *       200:
 *         description: Attendance records updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/MealAttendance'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /meal-attendance/{houseId}/{date}:
 *   delete:
 *     summary: Delete meal attendance for a user on a specific date
 *     tags: [MealAttendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: date
 *         required: true
 *         schema:
 *           type: string
 *           format: date
 *         description: Date in YYYY-MM-DD format
 *     responses:
 *       200:
 *         description: Attendance deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       404:
 *         description: Attendance record not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /meal-attendance/{houseId}/{year}/{month}/summary:
 *   get:
 *     summary: Get meal attendance summary for a house in a specific month
 *     tags: [MealAttendance]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *         description: Year
 *       - in: path
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month number (1-12)
 *     responses:
 *       200:
 *         description: Meal attendance summary for the month
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MealAttendanceSummary'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       500:
 *         description: Server error
 */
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