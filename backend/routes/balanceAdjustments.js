const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { BalanceAdjustmentService } = require('../services/balanceAdjustmentService');

// Initialize the balance adjustment service
const balanceAdjustmentService = new BalanceAdjustmentService(supabase);

// Get all balance adjustments for a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;

    // Check if user is a member of this house
    const isMember = await balanceAdjustmentService.isHouseMember(houseId, userId);
    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get balance adjustments
    const adjustments = await balanceAdjustmentService.getBalanceAdjustments(houseId);
    res.json(adjustments);
  } catch (error) {
    console.error('Error in get balance adjustments:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Get combined balances for a house
router.get('/:houseId/combined', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;

    // Check if user is a member of this house
    const isMember = await balanceAdjustmentService.isHouseMember(houseId, userId);
    if (!isMember) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get combined balances
    const balances = await balanceAdjustmentService.getCombinedBalances(houseId);
    res.json(balances);
  } catch (error) {
    console.error('Error in get combined balances:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Add balance to a user
router.post('/:houseId/add', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { user_id, amount, description } = req.body;
    const adminId = req.user.id;

    // Validate required fields
    if (!user_id) {
      return res.status(400).json({ message: 'User ID is required' });
    }
    if (!amount) {
      return res.status(400).json({ message: 'Amount is required' });
    }

    // Add balance
    const result = await balanceAdjustmentService.addBalance(
      houseId,
      adminId,
      user_id,
      amount,
      description || ''
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error in add balance:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Reduce balance from a user
router.post('/:houseId/reduce', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { user_id, amount, description } = req.body;
    const adminId = req.user.id;

    // Validate required fields
    if (!user_id) {
      return res.status(400).json({ message: 'User ID is required' });
    }
    if (!amount) {
      return res.status(400).json({ message: 'Amount is required' });
    }

    // Reduce balance
    const result = await balanceAdjustmentService.reduceBalance(
      houseId,
      adminId,
      user_id,
      amount,
      description || ''
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error in reduce balance:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Transfer balance between users
router.post('/:houseId/transfer', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { from_user_id, to_user_id, amount, description } = req.body;
    const adminId = req.user.id;

    // Validate required fields
    if (!from_user_id) {
      return res.status(400).json({ message: 'From user ID is required' });
    }
    if (!to_user_id) {
      return res.status(400).json({ message: 'To user ID is required' });
    }
    if (!amount) {
      return res.status(400).json({ message: 'Amount is required' });
    }

    // Transfer balance
    const result = await balanceAdjustmentService.transferBalance(
      houseId,
      adminId,
      from_user_id,
      to_user_id,
      amount,
      description || ''
    );

    res.status(201).json(result);
  } catch (error) {
    console.error('Error in transfer balance:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

module.exports = router; 