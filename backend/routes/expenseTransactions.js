const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { ExpenseTransactionService } = require('../services/expenseTransactionService');

// Initialize the expense transaction service
const expenseTransactionService = new ExpenseTransactionService(supabase);

// Get all expense transactions for a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    
    console.log(`[GET /expense-transactions/${houseId}] Request received from user ${userId}`);

    // Check if user is a member of this house
    const isMember = await expenseTransactionService.isHouseMember(houseId, userId);
    console.log(`[GET /expense-transactions/${houseId}] User ${userId} is member: ${isMember}`);
    
    if (!isMember) {
      console.log(`[GET /expense-transactions/${houseId}] Access denied for user ${userId} - not a member`);
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get all expense transactions for the house
    const transactions = await expenseTransactionService.getExpenseTransactions(houseId);
    
    // Ensure transactions is always an array
    if (!Array.isArray(transactions)) {
      console.error(`[GET /expense-transactions/${houseId}] Transactions is not an array:`, transactions);
      return res.json([]);  // Return empty array if not an array
    }
    
    console.log(`[GET /expense-transactions/${houseId}] Retrieved ${transactions.length} transactions`);
    res.json(transactions);
  } catch (error) {
    console.error(`[GET /expense-transactions/${req.params.houseId}] Error:`, error);
    // Return empty array on error instead of error response
    res.json([]);
  }
});

// Create a new expense transaction
router.post('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const expenseData = req.body;

    console.log(`[POST /expense-transactions/${houseId}] Creating expense for house ${houseId} by user ${userId}:`, expenseData);
    
    // Create expense transaction
    const transaction = await expenseTransactionService.createExpenseTransaction(houseId, userId, expenseData);
    console.log(`[POST /expense-transactions/${houseId}] Expense created successfully:`, transaction);
    
    res.status(201).json(transaction);
  } catch (error) {
    console.error(`[POST /expense-transactions/${req.params.houseId}] Error:`, error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Update an expense transaction
router.put('/:houseId/transaction/:expenseId', auth, async (req, res) => {
  try {
    const { houseId, expenseId } = req.params;
    const userId = req.user.id;
    const expenseData = req.body;

    // Update expense transaction
    const updatedTransaction = await expenseTransactionService.updateExpenseTransaction(
      houseId, expenseId, userId, expenseData
    );
    res.json(updatedTransaction);
  } catch (error) {
    console.error('Error in update expense transaction:', error);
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
    const result = await expenseTransactionService.deleteExpenseTransaction(houseId, expenseId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error in delete expense transaction:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Get house balance summary
router.get('/:houseId/summary', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;

    console.log(`[GET /expense-transactions/${houseId}/summary] Request received from user ${userId}`);

    // Check if user is a member of this house
    const isMember = await expenseTransactionService.isHouseMember(houseId, userId);
    console.log(`[GET /expense-transactions/${houseId}/summary] User ${userId} is member: ${isMember}`);
    
    if (!isMember) {
      console.log(`[GET /expense-transactions/${houseId}/summary] Access denied for user ${userId} - not a member`);
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get expense summary
    const summary = await expenseTransactionService.getExpenseSummary(houseId);
    console.log(`[GET /expense-transactions/${houseId}/summary] Summary retrieved successfully`);
    
    // Ensure summary has valid structure with arrays
    if (!summary || typeof summary !== 'object') {
      console.error(`[GET /expense-transactions/${houseId}/summary] Invalid summary:`, summary);
      return res.json({ member_balances: [], settlements: [] });
    }
    
    // Ensure member_balances is an array
    if (!Array.isArray(summary.member_balances)) {
      console.error(`[GET /expense-transactions/${houseId}/summary] member_balances is not an array:`, summary.member_balances);
      summary.member_balances = [];
    }
    
    // Ensure settlements is an array
    if (!Array.isArray(summary.settlements)) {
      console.error(`[GET /expense-transactions/${houseId}/summary] settlements is not an array:`, summary.settlements);
      summary.settlements = [];
    }
    
    res.json(summary);
  } catch (error) {
    console.error(`[GET /expense-transactions/${req.params.houseId}/summary] Error:`, error);
    // Return a valid summary object with empty arrays on error
    res.json({ 
      member_balances: [], 
      settlements: [],
      error_message: error.message || 'An error occurred while fetching summary data'
    });
  }
});

// Record a settlement transaction
router.post('/:houseId/settlement', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const { toUserId, amount, description } = req.body;

    console.log(`[POST /expense-transactions/${houseId}/settlement] Recording settlement from ${userId} to ${toUserId} for amount ${amount}`);
    
    // Check if user is a member of this house
    const isMember = await expenseTransactionService.isHouseMember(houseId, userId);
    console.log(`[POST /expense-transactions/${houseId}/settlement] User ${userId} is member: ${isMember}`);
    
    if (!isMember) {
      console.log(`[POST /expense-transactions/${houseId}/settlement] Access denied for user ${userId} - not a member`);
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Validate required fields
    if (!toUserId) {
      return res.status(400).json({ message: 'Recipient user ID is required' });
    }

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Valid amount is required' });
    }

    // Record settlement
    const result = await expenseTransactionService.recordSettlement(
      houseId, 
      userId, 
      toUserId, 
      amount, 
      description || 'Settlement payment'
    );
    
    console.log(`[POST /expense-transactions/${houseId}/settlement] Settlement recorded successfully: ${result.id}`);
    res.status(201).json(result);
  } catch (error) {
    console.error(`[POST /expense-transactions/${req.params.houseId}/settlement] Error:`, error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

module.exports = router; 