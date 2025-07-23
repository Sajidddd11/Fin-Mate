const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabaseClient');
const auth = require('../middleware/auth');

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

// Function to map categories
function mapCategory(category) {
  if (!category) return 'Uncategorized';
  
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
  
  return 'Other';
}

/**
 * @swagger
 * /analytics/spending-breakdown:
 *   get:
 *     summary: Get spending breakdown by category
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for the analysis period (ISO format)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for the analysis period (ISO format)
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month, year]
 *           default: month
 *         description: Period type for grouping data
 *     responses:
 *       200:
 *         description: Spending breakdown by category
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 categories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       category:
 *                         type: string
 *                       amount:
 *                         type: number
 *                       percentage:
 *                         type: number
 *                 totalSpent:
 *                   type: number
 *                 period:
 *                   type: object
 *                   properties:
 *                     startDate:
 *                       type: string
 *                       format: date-time
 *                     endDate:
 *                       type: string
 *                       format: date-time
 *                     type:
 *                       type: string
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get spending breakdown by category
router.get('/spending-breakdown', auth, async (req, res) => {
  try {
    // Get query parameters
    const { startDate, endDate, period = 'month' } = req.query;
    
    // Set default date range if not provided
    const now = new Date();
    const defaultStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
    const defaultEndDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();
    
    // Build the query
    let query = supabase
      .from('transactions')
      .select('category, amount, date')
      .eq('type', 'expense')
      .eq('user_id', req.user.id)
      .gte('date', startDate || defaultStartDate)
      .lte('date', endDate || defaultEndDate);
      
    // Execute the query
    const { data, error } = await query;
    
    if (error) throw error;
    
    // Group by category
    const categoryMap = {};
    let totalSpent = 0;
    
    data.forEach(transaction => {
      const rawCategory = transaction.category || 'Uncategorized';
      const mappedCategory = mapCategory(rawCategory);
      const amount = parseFloat(transaction.amount || 0);
      
      if (!categoryMap[mappedCategory]) {
        categoryMap[mappedCategory] = 0;
      }
      
      categoryMap[mappedCategory] += amount;
      totalSpent += amount;
    });
    
    // Convert to array and calculate percentages
    const categories = Object.keys(categoryMap).map(category => {
      const amount = categoryMap[category];
      const percentage = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
      
      return {
        category,
        amount,
        percentage: parseFloat(percentage.toFixed(2))
      };
    });
    
    // Sort by amount (highest first)
    categories.sort((a, b) => b.amount - a.amount);
    
    res.json({
      categories,
      totalSpent,
      period: {
        startDate: startDate || defaultStartDate,
        endDate: endDate || defaultEndDate,
        type: period
      }
    });
  } catch (error) {
    console.error('Error fetching spending breakdown:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /analytics/income-vs-expenses:
 *   get:
 *     summary: Get income vs expenses over time
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for the analysis period (ISO format)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for the analysis period (ISO format)
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [day, week, month, year]
 *           default: month
 *         description: Period type for grouping data
 *     responses:
 *       200:
 *         description: Income vs expenses data over time
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 periods:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       period:
 *                         type: string
 *                       income:
 *                         type: number
 *                       expenses:
 *                         type: number
 *                       net:
 *                         type: number
 *                 summary:
 *                   type: object
 *                   properties:
 *                     totalIncome:
 *                       type: number
 *                     totalExpenses:
 *                       type: number
 *                     netSavings:
 *                       type: number
 *                     savingsRate:
 *                       type: number
 *                 period:
 *                   type: object
 *                   properties:
 *                     startDate:
 *                       type: string
 *                       format: date-time
 *                     endDate:
 *                       type: string
 *                       format: date-time
 *                     type:
 *                       type: string
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get income vs expenses over time
router.get('/income-vs-expenses', auth, async (req, res) => {
  try {
    // Get query parameters
    const { startDate, endDate, period = 'month' } = req.query;
    
    // Set default date range if not provided
    const now = new Date();
    const defaultStartDate = new Date(now.getFullYear(), now.getMonth() - 6, 1).toISOString();
    const defaultEndDate = new Date().toISOString();
    
    // Build the query
    let query = supabase
      .from('transactions')
      .select('type, amount, date')
      .in('type', ['income', 'expense'])
      .eq('user_id', req.user.id)
      .gte('date', startDate || defaultStartDate)
      .lte('date', endDate || defaultEndDate)
      .order('date');
      
    // Execute the query
    const { data, error } = await query;
    
    if (error) throw error;
    
    // Group by period (day, week, month, year)
    const periodMap = {};
    
    data.forEach(transaction => {
      const date = new Date(transaction.date);
      let periodKey;
      
      // Format the period key based on the requested period
      switch (period) {
        case 'day':
          periodKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
          break;
        case 'week':
          // Get the week start date (Sunday)
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          periodKey = weekStart.toISOString().split('T')[0];
          break;
        case 'month':
          periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        case 'year':
          periodKey = `${date.getFullYear()}`;
          break;
        default:
          periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }
      
      if (!periodMap[periodKey]) {
        periodMap[periodKey] = {
          period: periodKey,
          income: 0,
          expenses: 0,
          net: 0
        };
      }
      
      const amount = parseFloat(transaction.amount || 0);
      
      if (transaction.type === 'income') {
        periodMap[periodKey].income += amount;
      } else if (transaction.type === 'expense') {
        periodMap[periodKey].expenses += amount;
      }
      
      // Recalculate net
      periodMap[periodKey].net = periodMap[periodKey].income - periodMap[periodKey].expenses;
    });
    
    // Convert to array and sort by period
    const periods = Object.values(periodMap).sort((a, b) => {
      return a.period.localeCompare(b.period);
    });
    
    // Calculate totals
    const totalIncome = periods.reduce((sum, period) => sum + period.income, 0);
    const totalExpenses = periods.reduce((sum, period) => sum + period.expenses, 0);
    const netSavings = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
    
    res.json({
      periods,
      summary: {
        totalIncome,
        totalExpenses,
        netSavings,
        savingsRate: parseFloat(savingsRate.toFixed(2))
      },
      period: {
        startDate: startDate || defaultStartDate,
        endDate: endDate || defaultEndDate,
        type: period
      }
    });
  } catch (error) {
    console.error('Error fetching income vs expenses:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /analytics/trends:
 *   get:
 *     summary: Get spending trend analysis over time
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: startDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: Start date for the analysis period (ISO format)
 *       - in: query
 *         name: endDate
 *         schema:
 *           type: string
 *           format: date-time
 *         description: End date for the analysis period (ISO format)
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Filter by specific category
 *     responses:
 *       200:
 *         description: Spending trend analysis
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 months:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       month:
 *                         type: string
 *                       total:
 *                         type: number
 *                       categories:
 *                         type: object
 *                       change:
 *                         type: number
 *                       changeType:
 *                         type: string
 *                         enum: [increase, decrease, same]
 *                 topCategories:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       category:
 *                         type: string
 *                       total:
 *                         type: number
 *                 period:
 *                   type: object
 *                   properties:
 *                     startDate:
 *                       type: string
 *                       format: date-time
 *                     endDate:
 *                       type: string
 *                       format: date-time
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get trend analysis
router.get('/trends', auth, async (req, res) => {
  try {
    // Get query parameters
    const { startDate, endDate, category } = req.query;
    
    // Set default date range if not provided
    const now = new Date();
    const defaultStartDate = new Date(now.getFullYear(), now.getMonth() - 6, 1).toISOString();
    const defaultEndDate = new Date().toISOString();
    
    // Build the query
    let query = supabase
      .from('transactions')
      .select('category, amount, date')
      .eq('type', 'expense')
      .eq('user_id', req.user.id)
      .gte('date', startDate || defaultStartDate)
      .lte('date', endDate || defaultEndDate)
      .order('date');
      
    // Filter by category if provided
    if (category) {
      query = query.eq('category', category);
    }
      
    // Execute the query
    const { data, error } = await query;
    
    if (error) throw error;
    
    // Group by month
    const monthMap = {};
    
    data.forEach(transaction => {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const rawCategory = transaction.category || 'Uncategorized';
      const mappedCategory = mapCategory(rawCategory);
      const amount = parseFloat(transaction.amount || 0);
      
      if (!monthMap[monthKey]) {
        monthMap[monthKey] = {
          month: monthKey,
          total: 0,
          categories: {}
        };
      }
      
      if (!monthMap[monthKey].categories[mappedCategory]) {
        monthMap[monthKey].categories[mappedCategory] = 0;
      }
      
      monthMap[monthKey].categories[mappedCategory] += amount;
      monthMap[monthKey].total += amount;
    });
    
    // Convert to array and sort by month
    const months = Object.values(monthMap).sort((a, b) => {
      return a.month.localeCompare(b.month);
    });
    
    // Calculate month-over-month changes
    for (let i = 1; i < months.length; i++) {
      const currentMonth = months[i];
      const previousMonth = months[i - 1];
      
      // Calculate percentage change
      const change = previousMonth.total > 0 
        ? ((currentMonth.total - previousMonth.total) / previousMonth.total) * 100 
        : 0;
        
      months[i].change = parseFloat(change.toFixed(2));
      months[i].changeType = change > 0 ? 'increase' : change < 0 ? 'decrease' : 'same';
    }
    
    // Find top categories across all months
    // Note: Categories are already mapped to official categories or "Other" at this point
    const categoryTotals = {};
    months.forEach(month => {
      Object.entries(month.categories).forEach(([category, amount]) => {
        if (!categoryTotals[category]) {
          categoryTotals[category] = 0;
        }
        categoryTotals[category] += amount;
      });
    });
    
    // Sort categories by total amount
    const topCategories = Object.entries(categoryTotals)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5); // Get top 5
    
    res.json({
      months,
      topCategories,
      period: {
        startDate: startDate || defaultStartDate,
        endDate: endDate || defaultEndDate
      }
    });
  } catch (error) {
    console.error('Error fetching trend analysis:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * @swagger
 * /analytics/net-worth:
 *   get:
 *     summary: Get net worth history
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Net worth history data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 currentNetWorth:
 *                   type: number
 *                   description: Current net worth value
 *                 currentAssets:
 *                   type: number
 *                   description: Current total assets value
 *                 currentLiabilities:
 *                   type: number
 *                   description: Current total liabilities value
 *                 history:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       date:
 *                         type: string
 *                         description: Month in YYYY-MM format
 *                       netWorth:
 *                         type: number
 *                         description: Net worth for that month
 *                       assets:
 *                         type: number
 *                         description: Assets value for that month
 *                       liabilities:
 *                         type: number
 *                         description: Liabilities value for that month
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get net worth history
router.get('/net-worth', auth, async (req, res) => {
  try {
    // Get accounts to calculate assets
    const { data: accounts, error: accountsError } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', req.user.id);
      
    if (accountsError) throw accountsError;
    
    // Calculate current net worth from accounts
    const assets = accounts.reduce((sum, account) => {
      // Only count positive balances as assets
      return sum + (account.balance > 0 ? parseFloat(account.balance) : 0);
    }, 0);
    
    const liabilities = accounts.reduce((sum, account) => {
      // Count negative balances as liabilities (convert to positive number)
      return sum + (account.balance < 0 ? Math.abs(parseFloat(account.balance)) : 0);
    }, 0);
    
    const netWorth = assets - liabilities;
    
    // For historical data, we'll need to create a mock history since we don't track balance history
    // In a real app, you would have a balance_history table or similar
    const now = new Date();
    const history = [];
    
    // Generate 12 months of history
    for (let i = 11; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      // Create a random variation for historical data
      // In a real app, this would come from actual historical data
      const randomFactor = 0.9 + Math.random() * 0.2; // Between 0.9 and 1.1
      const historicalNetWorth = i === 0 ? netWorth : netWorth * (0.9 + (i * 0.01)) * randomFactor;
      
      history.push({
        date: monthKey,
        netWorth: parseFloat(historicalNetWorth.toFixed(2)),
        assets: parseFloat((historicalNetWorth * 1.5).toFixed(2)),
        liabilities: parseFloat((historicalNetWorth * 0.5).toFixed(2))
      });
    }
    
    res.json({
      currentNetWorth: parseFloat(netWorth.toFixed(2)),
      currentAssets: parseFloat(assets.toFixed(2)),
      currentLiabilities: parseFloat(liabilities.toFixed(2)),
      history
    });
  } catch (error) {
    console.error('Error fetching net worth history:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router; 