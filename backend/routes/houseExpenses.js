const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { HouseExpenseService } = require('../services/houseExpenseService');

// Initialize the house expense service
const houseExpenseService = new HouseExpenseService(supabase);

/**
 * @swagger
 * components:
 *   schemas:
 *     HouseExpense:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The expense ID
 *         house_id:
 *           type: string
 *           format: uuid
 *           description: The house ID
 *         created_by:
 *           type: string
 *           format: uuid
 *           description: User ID of expense creator
 *         amount:
 *           type: number
 *           format: float
 *           description: Expense amount
 *         description:
 *           type: string
 *           description: Expense description
 *         expense_date:
 *           type: string
 *           format: date
 *           description: Date of expense
 *         is_meal:
 *           type: boolean
 *           description: Whether this is a meal expense
 *         is_approved:
 *           type: boolean
 *           description: Whether the expense is approved
 *         approved_by:
 *           type: string
 *           format: uuid
 *           description: User ID of approver
 *         approved_at:
 *           type: string
 *           format: date-time
 *           description: Approval timestamp
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 *     ExpenseSummary:
 *       type: object
 *       properties:
 *         month:
 *           type: integer
 *           description: Month number (1-12)
 *         year:
 *           type: integer
 *           description: Year
 *         total_expenses:
 *           type: number
 *           format: float
 *           description: Total expenses for the period
 *         meal_expenses:
 *           type: number
 *           format: float
 *           description: Total meal expenses
 *         non_meal_expenses:
 *           type: number
 *           format: float
 *           description: Total non-meal expenses
 *         meal_cost_per_unit:
 *           type: number
 *           format: float
 *           description: Cost per meal unit
 *         total_meal_units:
 *           type: number
 *           format: float
 *           description: Total meal units consumed
 *         member_count:
 *           type: integer
 *           description: Number of house members
 *         member_balances:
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
 *               meal_share:
 *                 type: number
 *                 format: float
 *               non_meal_share:
 *                 type: number
 *                 format: float
 *               total_share:
 *                 type: number
 *                 format: float
 *               contribution:
 *                 type: number
 *                 format: float
 *               balance:
 *                 type: number
 *                 format: float
 */

/**
 * @swagger
 * /house-expenses/{houseId}:
 *   get:
 *     summary: Get all expenses for a house
 *     tags: [HouseExpenses]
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
 *     responses:
 *       200:
 *         description: List of house expenses
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/HouseExpense'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       500:
 *         description: Server error
 */
// Get all expenses for a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;

    // Check if user is a member of this house
    const isMember = await houseExpenseService.isHouseMember(houseId, userId);
    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get all expenses for the house
    const expenses = await houseExpenseService.getExpenses(houseId);
    res.json(expenses);
  } catch (error) {
    console.error('Error in get expenses:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

/**
 * @swagger
 * /house-expenses/{houseId}:
 *   post:
 *     summary: Create a new expense
 *     tags: [HouseExpenses]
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
 *             type: object
 *             required:
 *               - amount
 *               - description
 *               - expense_date
 *             properties:
 *               amount:
 *                 type: number
 *                 format: float
 *                 description: Expense amount
 *               description:
 *                 type: string
 *                 description: Expense description
 *               expense_date:
 *                 type: string
 *                 format: date
 *                 description: Date of expense
 *               is_meal:
 *                 type: boolean
 *                 description: Whether this is a meal expense
 *     responses:
 *       201:
 *         description: Expense created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HouseExpense'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       500:
 *         description: Server error
 */
// Create a new expense
router.post('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const expenseData = req.body;

    // Create expense
    const expense = await houseExpenseService.createExpense(houseId, userId, expenseData);
    res.status(201).json(expense);
  } catch (error) {
    console.error('Error in create expense:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

/**
 * @swagger
 * /house-expenses/{houseId}/expense/{expenseId}:
 *   put:
 *     summary: Update an expense (only creator can update if not approved)
 *     tags: [HouseExpenses]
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
 *         name: expenseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Expense ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *                 format: float
 *                 description: Expense amount
 *               description:
 *                 type: string
 *                 description: Expense description
 *               expense_date:
 *                 type: string
 *                 format: date
 *                 description: Date of expense
 *               is_meal:
 *                 type: boolean
 *                 description: Whether this is a meal expense
 *     responses:
 *       200:
 *         description: Expense updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HouseExpense'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to update this expense
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Server error
 */
// Update an expense (only creator can update if not approved)
router.put('/:houseId/expense/:expenseId', auth, async (req, res) => {
  try {
    const { houseId, expenseId } = req.params;
    const userId = req.user.id;
    const expenseData = req.body;

    // Update expense
    const updatedExpense = await houseExpenseService.updateExpense(houseId, expenseId, userId, expenseData);
    res.json(updatedExpense);
  } catch (error) {
    console.error('Error in update expense:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

/**
 * @swagger
 * /house-expenses/{houseId}/expense/{expenseId}:
 *   delete:
 *     summary: Delete an expense (only creator can delete if not approved)
 *     tags: [HouseExpenses]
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
 *         name: expenseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Expense ID
 *     responses:
 *       200:
 *         description: Expense deleted successfully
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
 *         description: Not authorized to delete this expense
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Server error
 */
// Delete an expense (only creator can delete if not approved)
router.delete('/:houseId/expense/:expenseId', auth, async (req, res) => {
  try {
    const { houseId, expenseId } = req.params;
    const userId = req.user.id;

    // Delete expense
    const result = await houseExpenseService.deleteExpense(houseId, expenseId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error in delete expense:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

/**
 * @swagger
 * /house-expenses/{houseId}/expense/{expenseId}/approve:
 *   post:
 *     summary: Approve an expense (admin only)
 *     tags: [HouseExpenses]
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
 *         name: expenseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Expense ID
 *     responses:
 *       200:
 *         description: Expense approved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HouseExpense'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not authorized to approve expenses
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Server error
 */
// Approve an expense (admin only)
router.post('/:houseId/expense/:expenseId/approve', auth, async (req, res) => {
  try {
    const { houseId, expenseId } = req.params;
    const userId = req.user.id;

    // Approve expense
    const approvedExpense = await houseExpenseService.approveExpense(houseId, expenseId, userId);
    res.json(approvedExpense);
  } catch (error) {
    console.error('Error in approve expense:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

/**
 * @swagger
 * /house-expenses/{houseId}/summary:
 *   get:
 *     summary: Get expense summary for a house (monthly)
 *     tags: [HouseExpenses]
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
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month number (1-12). Defaults to current month if not provided.
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Year. Defaults to current year if not provided.
 *     responses:
 *       200:
 *         description: Monthly expense summary
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ExpenseSummary'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Not a member of this house
 *       500:
 *         description: Server error
 */
// Get expense summary for a house (monthly)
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
    const targetMonth = month ? parseInt(month) : currentDate.getMonth() + 1; // JS months are 0-indexed
    const targetYear = year ? parseInt(year) : currentDate.getFullYear();

    // Calculate start and end dates for the month
    const startDate = `${targetYear}-${targetMonth.toString().padStart(2, '0')}-01`;
    const endDate = new Date(targetYear, targetMonth, 0).toISOString().split('T')[0]; // Last day of month

    // Get approved expenses for the month
    const { data: expenses, error: expensesError } = await supabase
      .from('house_expenses')
      .select('*')
      .eq('house_id', houseId)
      .eq('is_approved', true)
      .gte('expense_date', startDate)
      .lte('expense_date', endDate);

    if (expensesError) {
      console.error('Error fetching expense summary:', expensesError);
      return res.status(500).json({ message: 'Failed to fetch expense summary', error: expensesError });
    }

    // Calculate totals
    const totalExpenses = expenses.reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const mealExpenses = expenses
      .filter(expense => expense.is_meal)
      .reduce((sum, expense) => sum + parseFloat(expense.amount), 0);
    const nonMealExpenses = totalExpenses - mealExpenses;

    // Get house members
    const { data: members, error: membersError } = await supabase
      .from('house_members')
      .select('user_id, users:user_id(name)')
      .eq('house_id', houseId);

    if (membersError) {
      console.error('Error fetching house members:', membersError);
      return res.status(500).json({ message: 'Failed to fetch house members', error: membersError });
    }

    // Calculate per-member share for non-meal expenses
    const memberCount = members.length;
    const nonMealSharePerMember = memberCount > 0 ? nonMealExpenses / memberCount : 0;

    // Get meal attendance for the month
    const { data: mealAttendance, error: attendanceError } = await supabase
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
    const { data: settings, error: settingsError } = await supabase
      .from('house_settings')
      .select('*')
      .eq('house_id', houseId)
      .single();

    if (settingsError) {
      console.error('Error fetching house settings:', settingsError);
      // Use default settings if not found
    }

    // Calculate meal factors
    const breakfastFactor = settings ? settings.breakfast_factor : 1.0;
    const lunchFactor = settings ? settings.lunch_factor : 1.0;
    const dinnerFactor = settings ? settings.dinner_factor : 1.0;

    // Calculate total meal units
    let totalMealUnits = 0;
    const memberMealUnits = {};

    // Initialize meal units for each member
    members.forEach(member => {
      memberMealUnits[member.user_id] = 0;
    });

    // Calculate meal units for each attendance record
    mealAttendance.forEach(record => {
      let recordUnits = 0;
      if (record.breakfast) {
        recordUnits += breakfastFactor;
      }
      if (record.lunch) {
        recordUnits += lunchFactor;
      }
      if (record.dinner) {
        recordUnits += dinnerFactor;
      }

      totalMealUnits += recordUnits;
      if (memberMealUnits[record.user_id] !== undefined) {
        memberMealUnits[record.user_id] += recordUnits;
      }
    });

    // Calculate meal cost per unit
    const mealCostPerUnit = totalMealUnits > 0 ? mealExpenses / totalMealUnits : 0;

    // Calculate total share for each member
    const memberShares = members.map(member => {
      const mealUnits = memberMealUnits[member.user_id] || 0;
      const mealShare = mealUnits * mealCostPerUnit;
      const nonMealShare = nonMealSharePerMember;
      const totalShare = mealShare + nonMealShare;

      return {
        user_id: member.user_id,
        name: member.users ? member.users.name : 'Unknown',
        meal_units: mealUnits,
        meal_share: mealShare,
        non_meal_share: nonMealShare,
        total_share: totalShare
      };
    });

    // Get expense contributions by member
    const memberContributions = {};
    expenses.forEach(expense => {
      if (!memberContributions[expense.created_by]) {
        memberContributions[expense.created_by] = 0;
      }
      memberContributions[expense.created_by] += parseFloat(expense.amount);
    });

    // Calculate final balance for each member
    const memberBalances = memberShares.map(share => {
      const contribution = memberContributions[share.user_id] || 0;
      const balance = contribution - share.total_share;
      return {
        ...share,
        contribution,
        balance
      };
    });

    // Prepare response
    const summary = {
      month: targetMonth,
      year: targetYear,
      total_expenses: totalExpenses,
      meal_expenses: mealExpenses,
      non_meal_expenses: nonMealExpenses,
      meal_cost_per_unit: mealCostPerUnit,
      total_meal_units: totalMealUnits,
      member_count: memberCount,
      member_balances: memberBalances
    };

    res.json(summary);
  } catch (error) {
    console.error('Error in expense summary:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 