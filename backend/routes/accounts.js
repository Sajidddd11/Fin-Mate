const express = require('express');
const router = express.Router();
const { supabase } = require('../config/supabaseClient');
const auth = require('../middleware/auth');

/**
 * @swagger
 * components:
 *   schemas:
 *     Account:
 *       type: object
 *       required:
 *         - name
 *         - type
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Auto-generated UUID of the account
 *         name:
 *           type: string
 *           description: Account name
 *         type:
 *           type: string
 *           description: Account type
 *           enum: [checking, savings, credit, investment, cash]
 *         balance:
 *           type: number
 *           description: Current balance
 *         initial_balance:
 *           type: number
 *           description: Initial balance when account was created
 *         is_bank_account:
 *           type: boolean
 *           description: Whether this is a bank account
 *         bank_name:
 *           type: string
 *           description: Name of the bank (if is_bank_account is true)
 *         account_number:
 *           type: string
 *           description: Account number (if is_bank_account is true)
 *         card_number:
 *           type: string
 *           description: Card number (if is_bank_account is true)
 *         api_key:
 *           type: string
 *           description: API key for bank sync (if is_bank_account is true)
 *         user_id:
 *           type: string
 *           format: uuid
 *           description: ID of the user who owns this account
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
 * /accounts:
 *   get:
 *     summary: Get all accounts for the logged-in user
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of accounts
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Account'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get all accounts for the logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
      
    if (error) throw error;
    
    res.json(data);
  } catch (err) {
    console.error('Error fetching accounts:', err);
    res.status(500).json({ message: 'Failed to fetch accounts' });
  }
});

/**
 * @swagger
 * /accounts/{id}:
 *   get:
 *     summary: Get a single account by ID
 *     tags: [Accounts]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Account ID
 *     responses:
 *       200:
 *         description: Account details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Account'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Account not found
 *       500:
 *         description: Server error
 */
// Get a single account by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();
      
    if (error) throw error;
    
    if (!data) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    res.json(data);
  } catch (err) {
    console.error('Error fetching account:', err);
    res.status(500).json({ message: 'Failed to fetch account' });
  }
});

/**
 * @swagger
 * /accounts:
 *   post:
 *     summary: Create a new account
 *     tags: [Accounts]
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
 *               - type
 *             properties:
 *               name:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [checking, savings, credit, investment, cash]
 *               initial_balance:
 *                 type: number
 *                 default: 0
 *               is_bank_account:
 *                 type: boolean
 *                 default: false
 *               bank_name:
 *                 type: string
 *               account_number:
 *                 type: string
 *               card_number:
 *                 type: string
 *     responses:
 *       201:
 *         description: Account created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Account'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Create a new account
router.post('/', auth, async (req, res) => {
  try {
    const { name, type, initial_balance, is_bank_account, bank_name, account_number, card_number } = req.body;
    
    // Generate a UUID for API key if it's a bank account
    let api_key = null;
    if (is_bank_account) {
      const { data: uuidData } = await supabase.rpc('generate_uuid');
      api_key = uuidData;
    }
    
    const accountData = {
      user_id: req.user.id,
      name,
      type,
      initial_balance: initial_balance || 0,
      balance: initial_balance || 0,
      is_bank_account: is_bank_account || false,
      bank_name: is_bank_account ? bank_name : null,
      account_number: is_bank_account ? account_number : null,
      card_number: is_bank_account && card_number ? card_number : null,
      api_key
    };
    
    const { data, error } = await supabase
      .from('accounts')
      .insert(accountData)
      .select()
      .single();
      
    if (error) throw error;
    
    res.status(201).json(data);
  } catch (err) {
    console.error('Error creating account:', err);
    res.status(500).json({ message: 'Failed to create account' });
  }
});

// Update an account
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, balance, is_bank_account, bank_name, account_number, card_number } = req.body;
    
    // Check if account exists and belongs to user
    const { data: existingAccount, error: fetchError } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();
      
    if (fetchError || !existingAccount) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    // Generate API key if converting to bank account
    let api_key = existingAccount.api_key;
    if (is_bank_account && !existingAccount.is_bank_account) {
      const { data: uuidData } = await supabase.rpc('generate_uuid');
      api_key = uuidData;
    }
    
    const updateData = {
      name,
      type,
      balance,
      is_bank_account: is_bank_account || false,
      updated_at: new Date().toISOString(),
      api_key
    };
    
    // Only include bank fields if it's a bank account
    if (is_bank_account) {
      updateData.bank_name = bank_name;
      updateData.account_number = account_number;
      updateData.card_number = card_number || null;
    }
    
    const { data, error } = await supabase
      .from('accounts')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();
      
    if (error) throw error;
    
    res.json(data);
  } catch (err) {
    console.error('Error updating account:', err);
    res.status(500).json({ message: 'Failed to update account' });
  }
});

// Delete an account
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if account exists and belongs to user
    const { data: existingAccount, error: fetchError } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .single();
      
    if (fetchError || !existingAccount) {
      return res.status(404).json({ message: 'Account not found' });
    }
    
    // Check if account has transactions
    const { count, error: countError } = await supabase
      .from('transactions')
      .select('*', { count: 'exact', head: true })
      .or(`from_account_id.eq.${id},to_account_id.eq.${id}`);
      
    if (countError) throw countError;
    
    if (count > 0) {
      return res.status(400).json({
        message: 'Cannot delete account with transactions. Delete all transactions first.'
      });
    }
    
    const { error } = await supabase
      .from('accounts')
      .delete()
      .eq('id', id);
      
    if (error) throw error;
    
    res.json({ message: 'Account deleted successfully' });
  } catch (err) {
    console.error('Error deleting account:', err);
    res.status(500).json({ message: 'Failed to delete account' });
  }
});

// Regenerate API key for bank account
router.post('/:id/regenerate-api-key', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if account exists, belongs to user, and is a bank account
    const { data: existingAccount, error: fetchError } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', id)
      .eq('user_id', req.user.id)
      .eq('is_bank_account', true)
      .single();
      
    if (fetchError || !existingAccount) {
      return res.status(404).json({ message: 'Bank account not found' });
    }
    
    // Generate new API key
    const { data: uuidData } = await supabase.rpc('generate_uuid');
    const api_key = uuidData;
    
    const { data, error } = await supabase
      .from('accounts')
      .update({ api_key, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
      
    if (error) throw error;
    
    res.json(data);
  } catch (err) {
    console.error('Error regenerating API key:', err);
    res.status(500).json({ message: 'Failed to regenerate API key' });
  }
});

module.exports = router; 