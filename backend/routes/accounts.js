const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');

// Get all accounts for a user
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: accounts, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', userId);

    if (error) {
      console.error('Error fetching accounts:', error);
      return res.status(500).json({ message: 'Error fetching accounts', error });
    }

    res.json(accounts);
  } catch (error) {
    console.error('Get accounts error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get a single account
router.get('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const accountId = req.params.id;

    const { data: account, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', accountId)
      .eq('user_id', userId)
      .single();

    if (error || !account) {
      return res.status(404).json({ message: 'Account not found' });
    }

    res.json(account);
  } catch (error) {
    console.error('Get account error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create a new account
router.post('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, type, initial_balance } = req.body;

    if (!name || !type || initial_balance === undefined) {
      return res.status(400).json({ message: 'Name, type, and initial balance are required' });
    }

    const { data: newAccount, error } = await supabase
      .from('accounts')
      .insert([
        { 
          name, 
          type, 
          balance: initial_balance, 
          initial_balance, 
          user_id: userId 
        }
      ])
      .select();

    if (error) {
      console.error('Error creating account:', error);
      return res.status(500).json({ message: 'Error creating account', error });
    }

    res.status(201).json(newAccount[0]);
  } catch (error) {
    console.error('Create account error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update an account
router.put('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const accountId = req.params.id;
    const { name, type, balance } = req.body;

    // Check if account exists and belongs to user
    const { data: existingAccount } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', accountId)
      .eq('user_id', userId)
      .single();

    if (!existingAccount) {
      return res.status(404).json({ message: 'Account not found' });
    }

    const updates = {};
    if (name) updates.name = name;
    if (type) updates.type = type;
    if (balance !== undefined) updates.balance = balance;

    const { data: updatedAccount, error } = await supabase
      .from('accounts')
      .update(updates)
      .eq('id', accountId)
      .eq('user_id', userId)
      .select();

    if (error) {
      console.error('Error updating account:', error);
      return res.status(500).json({ message: 'Error updating account', error });
    }

    res.json(updatedAccount[0]);
  } catch (error) {
    console.error('Update account error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete an account
router.delete('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const accountId = req.params.id;

    // Check if account exists and belongs to user
    const { data: existingAccount } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', accountId)
      .eq('user_id', userId)
      .single();

    if (!existingAccount) {
      return res.status(404).json({ message: 'Account not found' });
    }

    // Check if there are transactions associated with this account
    const { data: transactions } = await supabase
      .from('transactions')
      .select('id')
      .or(`from_account_id.eq.${accountId},to_account_id.eq.${accountId}`)
      .limit(1);

    if (transactions && transactions.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete account with transactions. Delete all transactions first.' 
      });
    }

    const { error } = await supabase
      .from('accounts')
      .delete()
      .eq('id', accountId)
      .eq('user_id', userId);

    if (error) {
      console.error('Error deleting account:', error);
      return res.status(500).json({ message: 'Error deleting account', error });
    }

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 