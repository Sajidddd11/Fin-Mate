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

// Helper function to determine date range based on period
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

// Get spending breakdown by category
router.get('/spending-breakdown', auth, async (req, res) => {
  try {
    // Get query parameters
    const { period = 'month' } = req.query;
    
    // Get date range based on period
    const { startDate, endDate } = getDateRange(period);
    
    // Build the query
    let query = supabase
      .from('transactions')
      .select('category, amount, date')
      .eq('type', 'expense')
      .eq('user_id', req.user.id)
      .gte('date', startDate)
      .lte('date', endDate);
      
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
        startDate,
        endDate,
        type: period
      }
    });
  } catch (error) {
    console.error('Error fetching spending breakdown:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get income vs expenses over time
router.get('/income-vs-expenses', auth, async (req, res) => {
  try {
    // Get query parameters
    const { period = 'month' } = req.query;
    
    // Get date range based on period
    const { startDate, endDate } = getDateRange(period);
    
    // Build the query
    let query = supabase
      .from('transactions')
      .select('type, amount, date')
      .in('type', ['income', 'expense'])
      .eq('user_id', req.user.id)
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date');
      
    // Execute the query
    const { data, error } = await query;
    
    if (error) throw error;
    
    // Group by period (day, week, month)
    const periodMap = {};
    
    data.forEach(transaction => {
      const date = new Date(transaction.date);
      let periodKey;
      
      // Format the period key based on the requested period
      switch (period) {
        case 'month':
          // Group by day for month view
          periodKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
          break;
        case 'quarter':
          // Group by week for quarter view
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          periodKey = weekStart.toISOString().split('T')[0];
          break;
        case 'year':
          // Group by month for year view
          periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        default:
          periodKey = date.toISOString().split('T')[0]; // Default to daily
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
        startDate,
        endDate,
        type: period
      }
    });
  } catch (error) {
    console.error('Error fetching income vs expenses:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router; 