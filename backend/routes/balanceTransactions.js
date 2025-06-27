const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { BalanceService } = require('../services/balanceService');

// Initialize the balance service
const balanceService = new BalanceService(supabase);

// Get expense transactions for a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { userId: targetUserId } = req.query;
    const userId = req.user.id;

    // Check if user is a member of this house
    const isMember = await balanceService.isHouseMember(houseId, userId);
    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get transactions
    const transactions = await balanceService.getTransactions(houseId, targetUserId);
    res.json(transactions);
  } catch (error) {
    console.error('Error in get balance transactions:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Add an expense transaction
router.post('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { amount, description, is_meal } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!amount) {
      return res.status(400).json({ message: 'Amount is required' });
    }

    // Create expense transaction
    const result = await balanceService.createExpenseTransaction(
      houseId, 
      userId, 
      amount, 
      description || '', 
      is_meal || false
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error in add expense transaction:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Delete an expense transaction
router.delete('/:houseId/transaction/:expenseId', auth, async (req, res) => {
  try {
    const { houseId, expenseId } = req.params;
    const userId = req.user.id;

    // Delete expense transaction
    const result = await balanceService.deleteExpenseTransaction(houseId, expenseId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error in delete expense transaction:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Get balance summary for a house
router.get('/:houseId/summary', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const { forceRecalculate } = req.query;
    
    console.log(`Fetching balance summary for house: ${houseId}, user: ${userId}, forceRecalculate: ${forceRecalculate}`);

    // Get balance summary
    const summary = await balanceService.getBalanceSummary(houseId, userId, forceRecalculate === 'true');
    res.json(summary);
  } catch (error) {
    console.error('Error in get balance summary:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Recalculate house balances (no-op in ledger system, for backward compatibility)
router.post('/:houseId/recalculate', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    
    // In the ledger system, this is a no-op
    const result = await balanceService.recalculateBalances(houseId);
    res.json(result);
  } catch (error) {
    console.error('Error in recalculate balances:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Export the router and the recalculateHouseBalances function for use in other modules
module.exports = {
  router,
  recalculateHouseBalances: balanceService.recalculateBalances.bind(balanceService)
}; 