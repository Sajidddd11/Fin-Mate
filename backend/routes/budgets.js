const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabaseClient');
const auth = require('../middleware/auth');

/**
 * @swagger
 * components:
 *   schemas:
 *     Budget:
 *       type: object
 *       required:
 *         - name
 *         - category
 *         - amount
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The budget ID
 *         user_id:
 *           type: string
 *           format: uuid
 *           description: ID of the user who owns this budget
 *         name:
 *           type: string
 *           description: Budget name
 *         category:
 *           type: string
 *           description: Budget category (or 'all' for all categories)
 *         amount:
 *           type: number
 *           description: Budget amount
 *         period:
 *           type: string
 *           enum: [weekly, monthly, quarterly, yearly]
 *           default: monthly
 *           description: Budget period
 *         alert_threshold:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 80
 *           description: Alert threshold percentage
 *         spent:
 *           type: number
 *           description: Amount spent so far
 *         description:
 *           type: string
 *           description: Budget description
 *         email_notifications:
 *           type: boolean
 *           description: Whether to send email notifications
 *         push_notifications:
 *           type: boolean
 *           description: Whether to send push notifications
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 */

/**
 * @swagger
 * /budgets:
 *   get:
 *     summary: Get all budgets for the logged-in user
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of budgets
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Budget'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get all budgets for the current user
router.get('/', auth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching budgets:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /budgets/{id}:
 *   get:
 *     summary: Get a specific budget by ID
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Budget ID
 *     responses:
 *       200:
 *         description: Budget details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Budget'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Budget not found
 *       500:
 *         description: Server error
 */
// Get a specific budget by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('budgets')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Budget not found' });
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching budget:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /budgets:
 *   post:
 *     summary: Create a new budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - category
 *               - amount
 *             properties:
 *               name:
 *                 type: string
 *                 description: Budget name
 *               category:
 *                 type: string
 *                 description: Budget category (or 'all' for all categories)
 *               amount:
 *                 type: number
 *                 description: Budget amount
 *               period:
 *                 type: string
 *                 enum: [weekly, monthly, quarterly, yearly]
 *                 default: monthly
 *                 description: Budget period
 *               alertThreshold:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 default: 80
 *                 description: Alert threshold percentage
 *               description:
 *                 type: string
 *                 description: Budget description
 *     responses:
 *       201:
 *         description: Budget created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Budget'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Create a new budget
router.post('/', auth, async (req, res) => {
  try {
    const { name, category, amount, period, alertThreshold, description } = req.body;
    
    if (!name || !category || !amount) {
      return res.status(400).json({ error: 'Name, category, and amount are required' });
    }

    const newBudget = {
      user_id: req.user.id,
      name,
      category,
      amount,
      period: period || 'monthly',
      alert_threshold: alertThreshold || 80,
      description,
      spent: 0,
      created_at: new Date(),
      updated_at: new Date()
    };

    const { data, error } = await supabase
      .from('budgets')
      .insert([newBudget])
      .select()
      .single();

    if (error) throw error;
    
    res.status(201).json(data);
  } catch (error) {
    console.error('Error creating budget:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /budgets/{id}:
 *   put:
 *     summary: Update a budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Budget ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Budget name
 *               category:
 *                 type: string
 *                 description: Budget category
 *               amount:
 *                 type: number
 *                 description: Budget amount
 *               period:
 *                 type: string
 *                 enum: [weekly, monthly, quarterly, yearly]
 *                 description: Budget period
 *               alertThreshold:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 100
 *                 description: Alert threshold percentage
 *               description:
 *                 type: string
 *                 description: Budget description
 *     responses:
 *       200:
 *         description: Budget updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Budget'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Budget not found
 *       500:
 *         description: Server error
 */
// Update a budget
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, category, amount, period, alertThreshold, description } = req.body;
    
    // First check if the budget exists and belongs to the user
    const { data: existingBudget, error: fetchError } = await supabase
      .from('budgets')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!existingBudget) return res.status(404).json({ error: 'Budget not found' });
    
    const updatedBudget = {
      name: name || existingBudget.name,
      category: category || existingBudget.category,
      amount: amount || existingBudget.amount,
      period: period || existingBudget.period,
      alert_threshold: alertThreshold || existingBudget.alert_threshold,
      description: description !== undefined ? description : existingBudget.description,
      updated_at: new Date()
    };

    const { data, error } = await supabase
      .from('budgets')
      .update(updatedBudget)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    console.error('Error updating budget:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /budgets/{id}:
 *   delete:
 *     summary: Delete a budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Budget ID
 *     responses:
 *       200:
 *         description: Budget deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Budget not found
 *       500:
 *         description: Server error
 */
// Delete a budget
router.delete('/:id', auth, async (req, res) => {
  try {
    // First check if the budget exists and belongs to the user
    const { data: existingBudget, error: fetchError } = await supabase
      .from('budgets')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!existingBudget) return res.status(404).json({ error: 'Budget not found' });
    
    const { error } = await supabase
      .from('budgets')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    
    res.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    console.error('Error deleting budget:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /budgets/{id}/progress:
 *   get:
 *     summary: Get budget progress based on transactions
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Budget ID
 *     responses:
 *       200:
 *         description: Budget progress details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 budget:
 *                   $ref: '#/components/schemas/Budget'
 *                 spent:
 *                   type: number
 *                   description: Amount spent so far
 *                 percentSpent:
 *                   type: number
 *                   description: Percentage of budget spent
 *                 isOverBudget:
 *                   type: boolean
 *                   description: Whether the budget is exceeded
 *                 isAlertThresholdReached:
 *                   type: boolean
 *                   description: Whether the alert threshold is reached
 *                 categoryBreakdown:
 *                   type: object
 *                   description: Breakdown of spending by category (for 'all' budgets)
 *                 dateRange:
 *                   type: object
 *                   properties:
 *                     start:
 *                       type: string
 *                       format: date-time
 *                     end:
 *                       type: string
 *                       format: date-time
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Budget not found
 *       500:
 *         description: Server error
 */
// Get budget progress (calculate spent amount based on transactions)
router.get('/:id/progress', auth, async (req, res) => {
  try {
    // First get the budget
    const { data: budget, error: budgetError } = await supabase
      .from('budgets')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (budgetError) throw budgetError;
    if (!budget) return res.status(404).json({ error: 'Budget not found' });
    
    // Get the date range based on budget period
    const now = new Date();
    let startDate, endDate;
    
    switch (budget.period) {
      case 'weekly':
        // Start from the beginning of the current week (Sunday)
        startDate = new Date(now);
        startDate.setDate(now.getDate() - now.getDay());
        startDate.setHours(0, 0, 0, 0);
        
        endDate = new Date(startDate);
        endDate.setDate(startDate.getDate() + 6);
        endDate.setHours(23, 59, 59, 999);
        break;
        
      case 'monthly':
        // Start from the beginning of the current month
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        break;
        
      case 'quarterly':
        // Start from the beginning of the current quarter
        const quarter = Math.floor(now.getMonth() / 3);
        startDate = new Date(now.getFullYear(), quarter * 3, 1);
        endDate = new Date(now.getFullYear(), (quarter + 1) * 3, 0, 23, 59, 59, 999);
        break;
        
      case 'yearly':
        // Start from the beginning of the current year
        startDate = new Date(now.getFullYear(), 0, 1);
        endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
        break;
        
      default:
        // Default to monthly
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    }
    
    // Format dates for the query
    const formattedStartDate = startDate.toISOString();
    const formattedEndDate = endDate.toISOString();
    
    // Build the query to get transactions
    let query = supabase
      .from('transactions')
      .select('amount, category')
      .eq('user_id', req.user.id)
      .eq('type', 'expense')
      .gte('date', formattedStartDate)
      .lte('date', formattedEndDate);
    
    // If the budget is for a specific category (not 'all'), filter by that category
    if (budget.category !== 'all') {
      query = query.eq('category', budget.category);
    }
    
    // Execute the query
    const { data: transactions, error: txError } = await query;
    
    if (txError) throw txError;
    
    // Calculate total spent
    const spent = transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
    
    // Calculate percentage spent
    const percentSpent = (spent / budget.amount) * 100;
    
    // Check if over budget
    const isOverBudget = spent > budget.amount;
    
    // Check if alert threshold reached
    const isAlertThresholdReached = percentSpent >= budget.alert_threshold;
    
    // Get category breakdown if this is an 'all' category budget
    let categoryBreakdown = null;
    if (budget.category === 'all' && transactions.length > 0) {
      const categories = {};
      
      transactions.forEach(tx => {
        // Handle empty or null categories
        const category = tx.category || 'Uncategorized';
        if (!categories[category]) {
          categories[category] = 0;
        }
        categories[category] += parseFloat(tx.amount || 0);
      });
      
      // Convert to array and sort by amount (highest first)
      categoryBreakdown = Object.keys(categories).map(category => ({
        category,
        amount: categories[category],
        percentage: (categories[category] / spent) * 100
      })).sort((a, b) => b.amount - a.amount);
    }
    
    // Update the budget's spent amount in the database
    const { error: updateError } = await supabase
      .from('budgets')
      .update({ 
        spent,
        updated_at: new Date().toISOString()
      })
      .eq('id', budget.id);
    
    if (updateError) throw updateError;
    
    res.json({
      budget,
      progress: {
        spent,
        remaining: Math.max(0, budget.amount - spent),
        percentSpent: Math.min(100, percentSpent),
        isOverBudget,
        isAlertThresholdReached,
        startDate: formattedStartDate,
        endDate: formattedEndDate,
        categoryBreakdown
      }
    });
  } catch (error) {
    console.error('Error getting budget progress:', error);
    res.status(500).json({ error: error.message });
  }
});

// Set budget alerts
router.post('/:id/alerts', auth, async (req, res) => {
  try {
    const { alertThreshold, emailNotifications, pushNotifications } = req.body;
    
    // First check if the budget exists and belongs to the user
    const { data: existingBudget, error: fetchError } = await supabase
      .from('budgets')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!existingBudget) return res.status(404).json({ error: 'Budget not found' });
    
    const updatedBudget = {
      alert_threshold: alertThreshold || existingBudget.alert_threshold,
      email_notifications: emailNotifications !== undefined ? emailNotifications : existingBudget.email_notifications,
      push_notifications: pushNotifications !== undefined ? pushNotifications : existingBudget.push_notifications,
      updated_at: new Date()
    };

    const { data, error } = await supabase
      .from('budgets')
      .update(updatedBudget)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    console.error('Error updating budget alerts:', error);
    res.status(500).json({ error: error.message });
  }
});

// Refresh all budgets for a user
router.post('/refresh', auth, async (req, res) => {
  try {
    // Get all budgets for this user
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', req.user.id);
    
    if (budgetsError) throw budgetsError;
    
    if (!budgets || budgets.length === 0) {
      return res.json({ message: 'No budgets to refresh' });
    }
    
    const now = new Date();
    const results = [];
    
    // Update each budget
    for (const budget of budgets) {
      // Get the date range based on budget period
      let startDate, endDate;
      
      switch (budget.period) {
        case 'weekly':
          // Start from the beginning of the current week (Sunday)
          startDate = new Date(now);
          startDate.setDate(now.getDate() - now.getDay());
          startDate.setHours(0, 0, 0, 0);
          
          endDate = new Date(startDate);
          endDate.setDate(startDate.getDate() + 6);
          endDate.setHours(23, 59, 59, 999);
          break;
          
        case 'monthly':
          // Start from the beginning of the current month
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
          break;
          
        case 'quarterly':
          // Start from the beginning of the current quarter
          const quarter = Math.floor(now.getMonth() / 3);
          startDate = new Date(now.getFullYear(), quarter * 3, 1);
          endDate = new Date(now.getFullYear(), (quarter + 1) * 3, 0, 23, 59, 59, 999);
          break;
          
        case 'yearly':
          // Start from the beginning of the current year
          startDate = new Date(now.getFullYear(), 0, 1);
          endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
          break;
          
        default:
          // Default to monthly
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      }
      
      // Format dates for the query
      const formattedStartDate = startDate.toISOString();
      const formattedEndDate = endDate.toISOString();
      
      // Build the query to get transactions
      let query = supabase
        .from('transactions')
        .select('amount')
        .eq('user_id', req.user.id)
        .eq('type', 'expense')
        .gte('date', formattedStartDate)
        .lte('date', formattedEndDate);
      
      // If the budget is for a specific category (not 'all'), filter by that category
      if (budget.category !== 'all') {
        query = query.eq('category', budget.category);
      }
      
      // Execute the query
      const { data: transactions, error: txError } = await query;
      
      if (txError) {
        console.error(`Error fetching transactions for budget ${budget.id}:`, txError);
        continue;
      }
      
      // Calculate total spent
      const spent = transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0);
      
      // Update the budget's spent amount
      const { error: updateError } = await supabase
        .from('budgets')
        .update({ 
          spent,
          updated_at: new Date().toISOString()
        })
        .eq('id', budget.id);
      
      if (updateError) {
        console.error(`Error updating budget ${budget.id}:`, updateError);
        continue;
      }
      
      results.push({
        id: budget.id,
        name: budget.name,
        category: budget.category,
        spent
      });
    }
    
    res.json({
      message: 'Budgets refreshed successfully',
      updated: results
    });
  } catch (error) {
    console.error('Error refreshing budgets:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router; 