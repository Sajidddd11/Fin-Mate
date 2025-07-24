const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabaseClient');
const auth = require('../middleware/auth');

// Import the OpenAI configuration
const { openai } = require('../config/openai');

// Define official categories list - must match the frontend categories
const officialCategories = [
  // Income categories
  'salary', 'freelance', 'investment', 'gift', 'other_income',
  
  // Expense categories
  'food', 'shopping', 'housing', 'transportation', 'utilities', 
  'entertainment', 'healthcare', 'education', 'personal', 'other_expense',
  
  // Special category for "all" (used in frontend filters)
  'all'
];

// Function to map categories (same as in analytics.js)
function mapCategory(category) {
  if (!category) return 'other_expense';
  
  // Check if the category is in our official list (case-insensitive)
  const normalizedCategory = category.toLowerCase().trim();
  
  // Special handling for "food & dining" which might be entered as just "food"
  if (normalizedCategory === 'food & dining' || normalizedCategory === 'food') {
    return 'food';
  }
  
  const matchedCategory = officialCategories.find(
    cat => cat.toLowerCase() === normalizedCategory
  );
  
  if (matchedCategory) {
    // Return the properly cased version from our official list
    return matchedCategory;
  }
  
  // Map everything else to other_expense for consistency
  return 'other_expense';
}

// Helper function to determine date range based on period (same as in analytics.js)
function getDateRange(period) {
  const now = new Date();
  let startDate, endDate;
  
  switch(period) {
    case 'month':
      // Current month
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of current month
      break;
    case 'quarter':
      // Last 3 months including current month
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of current month
      break;
    case 'year':
      // Last 12 months including current month
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of current month
      break;
    default:
      // Default to current month
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0); // Last day of current month
  }
  
  return {
    startDate: startDate.toISOString(),
    endDate: endDate.toISOString()
  };
}

// Calculate averages based on time range (same logic as frontend)
async function calculateAverages(userId, timeRange) {
  try {
    // Determine the actual number of months based on the selected time range
    let numMonths;
    switch(timeRange) {
      case 'month':
        numMonths = 1;
        break;
      case 'quarter':
        numMonths = 3;
        break;
      case 'year':
        numMonths = 12;
        break;
      default:
        numMonths = 3; // Default to quarter
    }
    
    // Get date range based on period
    const { startDate, endDate } = getDateRange(timeRange);
    
    // Get transactions for the period
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('type, amount, date, category')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate);
      
    if (txError) throw txError;
    
    // Group by type and category
    let totalIncome = 0;
    const categoryTotals = {};
    
    transactions.forEach(transaction => {
      if (transaction.type === 'income') {
        totalIncome += parseFloat(transaction.amount || 0);
      } else if (transaction.type === 'expense') {
        const mappedCategory = mapCategory(transaction.category);
        
        if (!categoryTotals[mappedCategory]) {
          categoryTotals[mappedCategory] = 0;
        }
        
        categoryTotals[mappedCategory] += parseFloat(transaction.amount || 0);
      }
    });
    
    // Calculate average income
    const avgIncome = parseFloat((totalIncome / numMonths).toFixed(2));
    
    // Calculate average for each category
    const averageCategories = Object.keys(categoryTotals).map(category => {
      const averageAmount = parseFloat((categoryTotals[category] / numMonths).toFixed(2));
      
      return {
        category,
        averageAmount,
        totalAmount: categoryTotals[category]
      };
    });
    
    return {
      categories: averageCategories,
      averageIncome: avgIncome,
      numMonths,
      timeRange
    };
  } catch (error) {
    console.error('Error calculating averages:', error);
    throw error;
  }
}

// Get transaction data for a specific period without averaging
async function getTransactionData(userId, timeRange) {
  try {
    // Get date range based on period
    const { startDate, endDate } = getDateRange(timeRange);
    
    // Get transactions for the period
    const { data: transactions, error: txError } = await supabase
      .from('transactions')
      .select('type, amount, date, category')
      .eq('user_id', userId)
      .gte('date', startDate)
      .lte('date', endDate);
      
    if (txError) throw txError;
    
    // Group by type and category
    let totalIncome = 0;
    const categoryTotals = {};
    
    transactions.forEach(transaction => {
      if (transaction.type === 'income') {
        totalIncome += parseFloat(transaction.amount || 0);
      } else if (transaction.type === 'expense') {
        const mappedCategory = mapCategory(transaction.category);
        
        if (!categoryTotals[mappedCategory]) {
          categoryTotals[mappedCategory] = 0;
        }
        
        categoryTotals[mappedCategory] += parseFloat(transaction.amount || 0);
      }
    });
    
    // Format categories
    const categories = Object.keys(categoryTotals).map(category => ({
      category,
      amount: categoryTotals[category]
    }));
    
    return {
      categories,
      totalIncome,
      timeRange
    };
  } catch (error) {
    console.error('Error getting transaction data:', error);
    throw error;
  }
}

// Get AI suggestions for goals
router.get('/ai-suggestions', auth, async (req, res) => {
  try {
    // Get existing goals
    const { data: goals, error: goalsError } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', req.user.id);
      
    if (goalsError) throw goalsError;
    
    // Calculate 3-month averages
    const averageData = await calculateAverages(req.user.id, 'quarter');
    
    // Get current month data (without averaging)
    const currentMonthData = await getTransactionData(req.user.id, 'month');
    
    console.log("Average data categories:", averageData.categories);
    console.log("Current month data categories:", currentMonthData.categories);
    
    // Format data for OpenAI
    const formattedGoals = goals.map(goal => ({
      name: goal.name,
      targetAmount: parseFloat(goal.target_amount),
      currentAmount: parseFloat(goal.current_amount),
      targetDate: goal.target_date,
      category: goal.category,
      description: goal.description,
      progress: goal.current_amount > 0 ? ((goal.current_amount / goal.target_amount) * 100).toFixed(1) + '%' : '0%'
    }));
    
    const formattedCategories = averageData.categories.map(cat => {
      // Find matching category in current month data
      const currentMonthCategory = currentMonthData.categories.find(c => c.category === cat.category);
      
      return {
        category: cat.category,
        averageMonthlyExpense: cat.averageAmount,
        currentMonthExpense: currentMonthCategory ? currentMonthCategory.amount : 0
      };
    });
    
    // Create the prompt for OpenAI
    const prompt = `
You are a financial advisor helping a user to achive their savings goals based on their financial data. Currency Should be in BDT.

Today's date is ${new Date().toISOString().split('T')[0]}.

The user's existing financial goals are:
${formattedGoals.length > 0 ? formattedGoals.map(goal => 
  `- ${goal.name}: Target amount ${goal.targetAmount}, to be achieved by ${goal.targetDate}, currently at ${goal.progress} progress`
).join('\n') : 'No existing goals yet.'}

Their average monthly income over the past 3 months is ${averageData.averageIncome}.
Their current month income is ${currentMonthData.totalIncome}.

Their average monthly expenses by category are:
${formattedCategories.map(cat => `- ${cat.category}: ${cat.averageMonthlyExpense}`).join('\n')}

Their current month expenses by category are:
${formattedCategories.map(cat => `- ${cat.category}: ${cat.currentMonthExpense}`).join('\n')}

Based on this information, suggest realistic ideas and adjustments to their expense to achive the goal within time. 
Consider their spending patterns and identify categories where they might be able to reduce expenses.
Keep your response concise, friendly and actionable, within 3-4 sentences.
`;

    console.log("=== OpenAI Prompt for Goal Suggestions ===");
    console.log(prompt);
    
    // Call OpenAI for suggestions
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-nano",
      messages: [
        { role: "system", content: "You are a helpful financial advisor providing concise savings goal suggestions." },
        { role: "user", content: prompt }
      ],
      max_tokens: 300
    });
    
    // Get the suggestion from OpenAI
    const suggestion = completion.choices[0].message.content.trim();
    
    // Return the suggestion
    res.json({ 
      suggestions: suggestion,
      data: {
        averageData,
        goals: formattedGoals
      }
    });
    
  } catch (error) {
    console.error('Error getting AI suggestions:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * components:
 *   schemas:
 *     GoalContribution:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The contribution ID
 *         goal_id:
 *           type: string
 *           format: uuid
 *           description: ID of the goal this contribution belongs to
 *         amount:
 *           type: number
 *           description: Contribution amount
 *         date:
 *           type: string
 *           format: date-time
 *           description: Contribution date
 *         description:
 *           type: string
 *           description: Contribution description
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *     Goal:
 *       type: object
 *       required:
 *         - name
 *         - target_amount
 *         - target_date
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The goal ID
 *         user_id:
 *           type: string
 *           format: uuid
 *           description: ID of the user who owns this goal
 *         name:
 *           type: string
 *           description: Goal name
 *         target_amount:
 *           type: number
 *           description: Target amount to save
 *         current_amount:
 *           type: number
 *           description: Current amount saved
 *         target_date:
 *           type: string
 *           format: date
 *           description: Target date to achieve the goal
 *         category:
 *           type: string
 *           description: Goal category
 *         description:
 *           type: string
 *           description: Goal description
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 *         goal_contributions:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/GoalContribution'
 *           description: List of contributions to this goal
 */

/**
 * @swagger
 * /goals:
 *   get:
 *     summary: Get all goals for the logged-in user
 *     tags: [Goals]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of goals
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Goal'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get all goals for the current user
router.get('/', auth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('goals')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching goals:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /goals/{id}:
 *   get:
 *     summary: Get a specific goal by ID
 *     tags: [Goals]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Goal ID
 *     responses:
 *       200:
 *         description: Goal details with contributions
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Goal'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Goal not found
 *       500:
 *         description: Server error
 */
// Get a specific goal by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('goals')
      .select('*, goal_contributions(*)')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Goal not found' });
    
    res.json(data);
  } catch (error) {
    console.error('Error fetching goal:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /goals:
 *   post:
 *     summary: Create a new goal
 *     tags: [Goals]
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
 *               - targetAmount
 *               - targetDate
 *             properties:
 *               name:
 *                 type: string
 *                 description: Goal name
 *               targetAmount:
 *                 type: number
 *                 description: Target amount to save
 *               currentAmount:
 *                 type: number
 *                 description: Current amount saved
 *                 default: 0
 *               targetDate:
 *                 type: string
 *                 format: date
 *                 description: Target date to achieve the goal
 *               category:
 *                 type: string
 *                 description: Goal category
 *               description:
 *                 type: string
 *                 description: Goal description
 *     responses:
 *       201:
 *         description: Goal created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Goal'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Create a new goal
router.post('/', auth, async (req, res) => {
  try {
    const { name, targetAmount, currentAmount, targetDate, category, description } = req.body;
    
    if (!name || !targetAmount || !targetDate) {
      return res.status(400).json({ error: 'Name, target amount, and target date are required' });
    }

    const newGoal = {
      user_id: req.user.id,
      name,
      target_amount: parseFloat(targetAmount),
      current_amount: parseFloat(currentAmount || 0),
      target_date: targetDate,
      category: category || null,
      description,
      created_at: new Date(),
      updated_at: new Date()
    };

    const { data, error } = await supabase
      .from('goals')
      .insert([newGoal])
      .select()
      .single();

    if (error) throw error;
    
    res.status(201).json(data);
  } catch (error) {
    console.error('Error creating goal:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /goals/{id}:
 *   put:
 *     summary: Update a goal
 *     tags: [Goals]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Goal ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Goal name
 *               targetAmount:
 *                 type: number
 *                 description: Target amount to save
 *               currentAmount:
 *                 type: number
 *                 description: Current amount saved
 *               targetDate:
 *                 type: string
 *                 format: date
 *                 description: Target date to achieve the goal
 *               category:
 *                 type: string
 *                 description: Goal category
 *               description:
 *                 type: string
 *                 description: Goal description
 *     responses:
 *       200:
 *         description: Goal updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Goal'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Goal not found
 *       500:
 *         description: Server error
 */
// Update a goal
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, targetAmount, currentAmount, targetDate, category, description } = req.body;
    
    // First check if the goal exists and belongs to the user
    const { data: existingGoal, error: fetchError } = await supabase
      .from('goals')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!existingGoal) return res.status(404).json({ error: 'Goal not found' });
    
    const updatedGoal = {
      name: name || existingGoal.name,
      target_amount: targetAmount !== undefined ? parseFloat(targetAmount) : existingGoal.target_amount,
      current_amount: currentAmount !== undefined ? parseFloat(currentAmount) : existingGoal.current_amount,
      target_date: targetDate || existingGoal.target_date,
      category: category !== undefined ? category : existingGoal.category,
      description: description !== undefined ? description : existingGoal.description,
      updated_at: new Date()
    };

    const { data, error } = await supabase
      .from('goals')
      .update(updatedGoal)
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) throw error;
    
    res.json(data);
  } catch (error) {
    console.error('Error updating goal:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /goals/{id}:
 *   delete:
 *     summary: Delete a goal
 *     tags: [Goals]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Goal ID
 *     responses:
 *       200:
 *         description: Goal deleted successfully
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
 *         description: Goal not found
 *       500:
 *         description: Server error
 */
// Delete a goal
router.delete('/:id', auth, async (req, res) => {
  try {
    // First check if the goal exists and belongs to the user
    const { data: existingGoal, error: fetchError } = await supabase
      .from('goals')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!existingGoal) return res.status(404).json({ error: 'Goal not found' });
    
    // First delete all contributions for this goal
    const { error: deleteContributionsError } = await supabase
      .from('goal_contributions')
      .delete()
      .eq('goal_id', req.params.id);
      
    if (deleteContributionsError) throw deleteContributionsError;
    
    // Then delete the goal itself
    const { error } = await supabase
      .from('goals')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    
    res.json({ message: 'Goal deleted successfully' });
  } catch (error) {
    console.error('Error deleting goal:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /goals/{id}/contribution:
 *   post:
 *     summary: Add a contribution to a goal
 *     tags: [Goals]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Goal ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *             properties:
 *               amount:
 *                 type: number
 *                 description: Contribution amount
 *               date:
 *                 type: string
 *                 format: date-time
 *                 description: Contribution date
 *               description:
 *                 type: string
 *                 description: Contribution description
 *     responses:
 *       201:
 *         description: Contribution added successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 contribution:
 *                   $ref: '#/components/schemas/GoalContribution'
 *                 goal:
 *                   $ref: '#/components/schemas/Goal'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Goal not found
 *       500:
 *         description: Server error
 */
// Add a contribution to a goal
router.post('/:id/contribution', auth, async (req, res) => {
  try {
    const { amount, date, description } = req.body;
    
    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }
    
    // First check if the goal exists and belongs to the user
    const { data: existingGoal, error: fetchError } = await supabase
      .from('goals')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (fetchError) throw fetchError;
    if (!existingGoal) return res.status(404).json({ error: 'Goal not found' });
    
    // Create the contribution
    const newContribution = {
      goal_id: req.params.id,
      amount: parseFloat(amount),
      date: date || new Date().toISOString(),
      description,
      created_at: new Date()
    };
    
    const { data: contribution, error: contributionError } = await supabase
      .from('goal_contributions')
      .insert([newContribution])
      .select()
      .single();
      
    if (contributionError) throw contributionError;
    
    // Update the goal's current amount
    const newCurrentAmount = existingGoal.current_amount + parseFloat(amount);
    
    const { data: updatedGoal, error: updateError } = await supabase
      .from('goals')
      .update({ 
        current_amount: newCurrentAmount,
        updated_at: new Date()
      })
      .eq('id', req.params.id)
      .select()
      .single();
      
    if (updateError) throw updateError;
    
    res.status(201).json({
      contribution,
      goal: updatedGoal
    });
  } catch (error) {
    console.error('Error adding contribution:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /goals/{id}/projection:
 *   get:
 *     summary: Get goal projection (monthly savings needed, etc.)
 *     tags: [Goals]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Goal ID
 *     responses:
 *       200:
 *         description: Goal projection details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 goal:
 *                   $ref: '#/components/schemas/Goal'
 *                 projection:
 *                   type: object
 *                   properties:
 *                     monthsRemaining:
 *                       type: number
 *                       description: Number of months remaining until target date
 *                     monthlySavingsNeeded:
 *                       type: number
 *                       description: Amount needed to save monthly to reach the goal
 *                     isCompleted:
 *                       type: boolean
 *                       description: Whether the goal is completed
 *                     percentComplete:
 *                       type: number
 *                       description: Percentage of goal completed
 *                     remaining:
 *                       type: number
 *                       description: Amount remaining to reach the goal
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Goal not found
 *       500:
 *         description: Server error
 */
// Get goal projection (calculate monthly savings needed, etc.)
router.get('/:id/projection', auth, async (req, res) => {
  try {
    // Get the goal
    const { data: goal, error: goalError } = await supabase
      .from('goals')
      .select('*')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    
    if (goalError) throw goalError;
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    
    // Calculate months remaining
    const now = new Date();
    const targetDate = new Date(goal.target_date);
    
    // If target date is in the past, return 0 months
    if (targetDate < now) {
      return res.json({
        goal,
        projection: {
          monthsRemaining: 0,
          monthlySavingsNeeded: 0,
          isCompleted: goal.current_amount >= goal.target_amount,
          percentComplete: Math.min(100, (goal.current_amount / goal.target_amount) * 100),
          remaining: Math.max(0, goal.target_amount - goal.current_amount)
        }
      });
    }
    
    // Calculate months between now and target date
    const monthDiff = (targetDate.getFullYear() - now.getFullYear()) * 12 + 
                      (targetDate.getMonth() - now.getMonth());
                      
    // Add partial month if we're not at the beginning of the month
    const monthsRemaining = monthDiff + (targetDate.getDate() >= now.getDate() ? 0 : -1);
    
    // Calculate how much needs to be saved monthly
    const remaining = goal.target_amount - goal.current_amount;
    const monthlySavingsNeeded = monthsRemaining > 0 ? remaining / monthsRemaining : remaining;
    
    // Calculate percentage complete
    const percentComplete = (goal.current_amount / goal.target_amount) * 100;
    
    // Check if goal is completed
    const isCompleted = goal.current_amount >= goal.target_amount;
    
    res.json({
      goal,
      projection: {
        monthsRemaining: Math.max(0, monthsRemaining),
        monthlySavingsNeeded: Math.max(0, monthlySavingsNeeded),
        isCompleted,
        percentComplete: Math.min(100, percentComplete),
        remaining: Math.max(0, remaining)
      }
    });
  } catch (error) {
    console.error('Error getting goal projection:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router; 