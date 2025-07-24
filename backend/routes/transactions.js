const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');

// Helper function to update budget spent amounts
const updateBudgetSpentAmounts = async (userId, category, amount, isNewTransaction = true) => {
  try {
    // If this is a new transaction, we need to add the amount to the budget
    // If it's an update or delete, we need to recalculate the entire budget
    
    // Get all budgets for this user that match the category or are "all" category
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('*')
      .eq('user_id', userId)
      .or(`category.eq.all,category.eq.${category || 'null'}`);
    
    if (budgetsError) {
      console.error('Error fetching budgets for update:', budgetsError);
      return;
    }
    
    if (!budgets || budgets.length === 0) {
      // No budgets to update
      return;
    }
    
    // For each affected budget, update the spent amount
    for (const budget of budgets) {
      if (isNewTransaction) {
        // For new transactions, just add the amount to the current spent value
        const newSpent = parseFloat(budget.spent || 0) + parseFloat(amount || 0);
        
        const { error: updateError } = await supabase
          .from('budgets')
          .update({ 
            spent: newSpent,
            updated_at: new Date().toISOString()
          })
          .eq('id', budget.id);
          
        if (updateError) {
          console.error(`Error updating budget ${budget.id} spent amount:`, updateError);
        }
      } else {
        // For updates/deletes, recalculate the entire budget
        // This is handled by the budget progress endpoint when viewed
        // But we could trigger a recalculation here if needed
      }
    }
  } catch (error) {
    console.error('Error updating budget spent amounts:', error);
  }
};

/**
 * @swagger
 * components:
 *   schemas:
 *     Transaction:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The transaction ID
 *         type:
 *           type: string
 *           enum: [income, expense, transfer]
 *           description: The type of transaction
 *         amount:
 *           type: number
 *           description: The transaction amount
 *         description:
 *           type: string
 *           description: Transaction description or merchant name
 *         category:
 *           type: string
 *           description: Transaction category
 *         date:
 *           type: string
 *           format: date
 *           description: Transaction date
 *         from_account_id:
 *           type: string
 *           format: uuid
 *           description: Source account ID (null for income)
 *         to_account_id:
 *           type: string
 *           format: uuid
 *           description: Destination account ID (null for expense)
 *         from_account:
 *           $ref: '#/components/schemas/Account'
 *         to_account:
 *           $ref: '#/components/schemas/Account'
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
 * /transactions:
 *   get:
 *     summary: Get all transactions for the logged-in user
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of transactions
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Transaction'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Get all transactions for a user
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all accounts belonging to the user
    const { data: accounts, error: accountsError } = await supabase
      .from('accounts')
      .select('id')
      .eq('user_id', userId);

    if (accountsError) {
      console.error('Error fetching accounts:', accountsError);
      return res.status(500).json({ message: 'Error fetching accounts', error: accountsError });
    }

    if (!accounts || accounts.length === 0) {
      return res.json([]);
    }

    // Extract account IDs
    const accountIds = accounts.map(account => account.id);

    // Get all transactions where from_account_id or to_account_id is in accountIds
    const { data: transactions, error } = await supabase
      .from('transactions')
      .select(`
        *,
        from_account:from_account_id(id, name, type),
        to_account:to_account_id(id, name, type)
      `)
      .in('from_account_id', accountIds)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching transactions:', error);
      return res.status(500).json({ message: 'Error fetching transactions', error });
    }

    // Also get transactions where to_account_id is in accountIds but from_account_id is not
    let receivedTransactions = [];
    if (accountIds.length > 0) {
      const { data: received, error: receivedError } = await supabase
        .from('transactions')
        .select(`
          *,
          from_account:from_account_id(id, name, type),
          to_account:to_account_id(id, name, type)
        `)
        .in('to_account_id', accountIds)
        .is('from_account_id', null)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false });

      if (receivedError) {
        console.error('Error fetching received transactions:', receivedError);
        return res.status(500).json({ message: 'Error fetching received transactions', error: receivedError });
      }

      receivedTransactions = received || [];
    }

    // Combine both sets of transactions
    const allTransactions = [...transactions, ...receivedTransactions];
    
    // Sort by date (newest first) and then by created_at (newest first)
    allTransactions.sort((a, b) => {
      const dateComparison = new Date(b.date) - new Date(a.date);
      if (dateComparison === 0) {
        // Secondary sort by created_at when dates are the same
        return new Date(b.created_at) - new Date(a.created_at);
      }
      return dateComparison;
    });

    res.json(allTransactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /transactions/{id}:
 *   get:
 *     summary: Get a single transaction by ID
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Transaction ID
 *     responses:
 *       200:
 *         description: Transaction details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Transaction'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Transaction not found
 *       500:
 *         description: Server error
 */
// Get a single transaction
router.get('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;

    // Get all accounts belonging to the user
    const { data: accounts } = await supabase
      .from('accounts')
      .select('id')
      .eq('user_id', userId);

    if (!accounts || accounts.length === 0) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Extract account IDs
    const accountIds = accounts.map(account => account.id);

    // Get the transaction
    const { data: transaction, error } = await supabase
      .from('transactions')
      .select(`
        *,
        from_account:from_account_id(id, name, type),
        to_account:to_account_id(id, name, type)
      `)
      .eq('id', transactionId)
      .or(`from_account_id.in.(${accountIds.join(',')}),to_account_id.in.(${accountIds.join(',')})`)
      .single();

    if (error || !transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (error) {
    console.error('Get transaction error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /transactions:
 *   post:
 *     summary: Create a new transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - type
 *               - amount
 *               - date
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [income, expense, transfer]
 *                 description: Transaction type
 *               amount:
 *                 type: number
 *                 description: Transaction amount
 *               description:
 *                 type: string
 *                 description: Transaction description
 *               category:
 *                 type: string
 *                 description: Transaction category
 *               date:
 *                 type: string
 *                 format: date
 *                 description: Transaction date
 *               from_account_id:
 *                 type: string
 *                 format: uuid
 *                 description: Source account ID (required for expense and transfer)
 *               to_account_id:
 *                 type: string
 *                 format: uuid
 *                 description: Destination account ID (required for income and transfer)
 *     responses:
 *       201:
 *         description: Transaction created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Transaction'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Create a new transaction
router.post('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { 
      type, 
      amount, 
      description, 
      category,
      date,
      from_account_id, 
      to_account_id 
    } = req.body;

    if (!type || amount === undefined || !date) {
      return res.status(400).json({ 
        message: 'Type, amount, and date are required' 
      });
    }

    // Validate transaction type
    if (!['income', 'expense', 'transfer'].includes(type)) {
      return res.status(400).json({ 
        message: 'Type must be income, expense, or transfer' 
      });
    }

    // Additional validation based on type
    if ((type === 'expense' || type === 'transfer') && !from_account_id) {
      return res.status(400).json({ message: 'From account is required for expense or transfer' });
    }

    if ((type === 'income' || type === 'transfer') && !to_account_id) {
      return res.status(400).json({ message: 'To account is required for income or transfer' });
    }

    // Verify account ownership
    if (from_account_id) {
      const { data: fromAccount } = await supabase
        .from('accounts')
        .select('id')
        .eq('id', from_account_id)
        .eq('user_id', userId)
        .single();

      if (!fromAccount) {
        return res.status(404).json({ message: 'From account not found or not owned by user' });
      }
    }

    if (to_account_id) {
      const { data: toAccount } = await supabase
        .from('accounts')
        .select('id')
        .eq('id', to_account_id)
        .eq('user_id', userId)
        .single();

      if (!toAccount) {
        return res.status(404).json({ message: 'To account not found or not owned by user' });
      }
    }

    // Start a transaction
    // Note: Supabase doesn't support true transactions, so we'll do our best with sequential operations
    
    // 1. Create the transaction record
    const { data: newTransaction, error: transactionError } = await supabase
      .from('transactions')
      .insert([
        { 
          user_id: userId,
          type,
          amount,
          description: description || '',
          category: category || '',
          date,
          from_account_id: from_account_id || null,
          to_account_id: to_account_id || null
        }
      ])
      .select();

    if (transactionError) {
      console.error('Error creating transaction:', transactionError);
      return res.status(500).json({ message: 'Error creating transaction', error: transactionError });
    }

    // 2. Update account balances
    if (from_account_id) {
      const { error: fromAccountError } = await supabase.rpc('decrease_account_balance', {
        p_account_id: from_account_id,
        p_amount: amount
      });

      if (fromAccountError) {
        console.error('Error updating from account balance:', fromAccountError);
        
        // Try to delete the transaction if account update fails
        await supabase.from('transactions').delete().eq('id', newTransaction[0].id);
        
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: fromAccountError 
        });
      }
    }

    if (to_account_id) {
      const { error: toAccountError } = await supabase.rpc('increase_account_balance', {
        p_account_id: to_account_id,
        p_amount: amount
      });

      if (toAccountError) {
        console.error('Error updating to account balance:', toAccountError);
        
        // Try to rollback
        if (from_account_id) {
          await supabase.rpc('increase_account_balance', {
            p_account_id: from_account_id,
            p_amount: amount
          });
        }
        
        await supabase.from('transactions').delete().eq('id', newTransaction[0].id);
        
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: toAccountError 
        });
      }
    }

    // 3. If this is an expense, update relevant budget spent amounts
    if (type === 'expense') {
      await updateBudgetSpentAmounts(userId, category, amount);
    }

    // Get the transaction with account details
    const { data: transaction } = await supabase
      .from('transactions')
      .select(`
        *,
        from_account:from_account_id(id, name, type),
        to_account:to_account_id(id, name, type)
      `)
      .eq('id', newTransaction[0].id)
      .single();

    res.status(201).json(transaction);
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a transaction
router.put('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;
    const { 
      type, 
      amount, 
      description, 
      category,
      date,
      from_account_id, 
      to_account_id 
    } = req.body;

    if (!type || amount === undefined || !date) {
      return res.status(400).json({ 
        message: 'Type, amount, and date are required' 
      });
    }

    // Validate transaction type
    if (!['income', 'expense', 'transfer'].includes(type)) {
      return res.status(400).json({ 
        message: 'Type must be income, expense, or transfer' 
      });
    }

    // Additional validation based on type
    if ((type === 'expense' || type === 'transfer') && !from_account_id) {
      return res.status(400).json({ message: 'From account is required for expense or transfer' });
    }

    if ((type === 'income' || type === 'transfer') && !to_account_id) {
      return res.status(400).json({ message: 'To account is required for income or transfer' });
    }

    // Verify account ownership
    if (from_account_id) {
      const { data: fromAccount } = await supabase
        .from('accounts')
        .select('id')
        .eq('id', from_account_id)
        .eq('user_id', userId)
        .single();

      if (!fromAccount) {
        return res.status(404).json({ message: 'From account not found or not owned by user' });
      }
    }

    if (to_account_id) {
      const { data: toAccount } = await supabase
        .from('accounts')
        .select('id')
        .eq('id', to_account_id)
        .eq('user_id', userId)
        .single();

      if (!toAccount) {
        return res.status(404).json({ message: 'To account not found or not owned by user' });
      }
    }

    // Get the original transaction
    const { data: originalTransaction, error: getError } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .single();

    if (getError || !originalTransaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Reverse the original account balance changes
    if (originalTransaction.from_account_id) {
      const { error: fromAccountError } = await supabase.rpc('increase_account_balance', {
        p_account_id: originalTransaction.from_account_id,
        p_amount: originalTransaction.amount
      });

      if (fromAccountError) {
        console.error('Error updating from account balance:', fromAccountError);
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: fromAccountError 
        });
      }
    }

    if (originalTransaction.to_account_id) {
      const { error: toAccountError } = await supabase.rpc('decrease_account_balance', {
        p_account_id: originalTransaction.to_account_id,
        p_amount: originalTransaction.amount
      });

      if (toAccountError) {
        console.error('Error updating to account balance:', toAccountError);
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: toAccountError 
        });
      }
    }

    // Update the transaction
    const { data: updatedTransaction, error: updateError } = await supabase
      .from('transactions')
      .update({ 
        type,
        amount,
        description: description || '',
        category: category || '',
        date,
        from_account_id: type === 'income' ? null : from_account_id,
        to_account_id: type === 'expense' ? null : to_account_id,
        updated_at: new Date()
      })
      .eq('id', transactionId)
      .select();

    if (updateError) {
      console.error('Error updating transaction:', updateError);
      
      // Try to rollback the original account changes
      if (originalTransaction.from_account_id) {
        await supabase.rpc('decrease_account_balance', {
          p_account_id: originalTransaction.from_account_id,
          p_amount: originalTransaction.amount
        });
      }
      
      if (originalTransaction.to_account_id) {
        await supabase.rpc('increase_account_balance', {
          p_account_id: originalTransaction.to_account_id,
          p_amount: originalTransaction.amount
        });
      }
      
      return res.status(500).json({ message: 'Error updating transaction', error: updateError });
    }

    // Apply the new account balance changes
    if (from_account_id) {
      const { error: fromAccountError } = await supabase.rpc('decrease_account_balance', {
        p_account_id: from_account_id,
        p_amount: amount
      });

      if (fromAccountError) {
        console.error('Error updating from account balance:', fromAccountError);
        
        // Try to rollback
        await supabase
          .from('transactions')
          .update(originalTransaction)
          .eq('id', transactionId);
          
        if (originalTransaction.from_account_id) {
          await supabase.rpc('decrease_account_balance', {
            p_account_id: originalTransaction.from_account_id,
            p_amount: originalTransaction.amount
          });
        }
        
        if (originalTransaction.to_account_id) {
          await supabase.rpc('increase_account_balance', {
            p_account_id: originalTransaction.to_account_id,
            p_amount: originalTransaction.amount
          });
        }
        
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: fromAccountError 
        });
      }
    }

    if (to_account_id) {
      const { error: toAccountError } = await supabase.rpc('increase_account_balance', {
        p_account_id: to_account_id,
        p_amount: amount
      });

      if (toAccountError) {
        console.error('Error updating to account balance:', toAccountError);
        
        // Try to rollback
        await supabase
          .from('transactions')
          .update(originalTransaction)
          .eq('id', transactionId);
          
        if (from_account_id) {
          await supabase.rpc('increase_account_balance', {
            p_account_id: from_account_id,
            p_amount: amount
          });
        }
        
        if (originalTransaction.from_account_id) {
          await supabase.rpc('decrease_account_balance', {
            p_account_id: originalTransaction.from_account_id,
            p_amount: originalTransaction.amount
          });
        }
        
        if (originalTransaction.to_account_id) {
          await supabase.rpc('increase_account_balance', {
            p_account_id: originalTransaction.to_account_id,
            p_amount: originalTransaction.amount
          });
        }
        
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: toAccountError 
        });
      }
    }

    // Get the updated transaction with account details
    const { data: transaction } = await supabase
      .from('transactions')
      .select(`
        *,
        from_account:from_account_id(id, name, type),
        to_account:to_account_id(id, name, type)
      `)
      .eq('id', transactionId)
      .single();

    res.json(transaction);
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a transaction
router.delete('/:id', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const transactionId = req.params.id;

    // Get all accounts belonging to the user
    const { data: accounts } = await supabase
      .from('accounts')
      .select('id')
      .eq('user_id', userId);

    if (!accounts || accounts.length === 0) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Extract account IDs
    const accountIds = accounts.map(account => account.id);

    // Get the transaction
    const { data: transaction, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('id', transactionId)
      .or(`from_account_id.in.(${accountIds.join(',')}),to_account_id.in.(${accountIds.join(',')})`)
      .single();

    if (error || !transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Reverse the account balance changes
    if (transaction.from_account_id) {
      const { error: fromAccountError } = await supabase.rpc('increase_account_balance', {
        p_account_id: transaction.from_account_id,
        p_amount: transaction.amount
      });

      if (fromAccountError) {
        console.error('Error updating from account balance:', fromAccountError);
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: fromAccountError 
        });
      }
    }

    if (transaction.to_account_id) {
      const { error: toAccountError } = await supabase.rpc('decrease_account_balance', {
        p_account_id: transaction.to_account_id,
        p_amount: transaction.amount
      });

      if (toAccountError) {
        console.error('Error updating to account balance:', toAccountError);
        
        // Try to rollback
        if (transaction.from_account_id) {
          await supabase.rpc('decrease_account_balance', {
            p_account_id: transaction.from_account_id,
            p_amount: transaction.amount
          });
        }
        
        return res.status(500).json({ 
          message: 'Error updating account balance', 
          error: toAccountError 
        });
      }
    }

    // Delete the transaction
    const { error: deleteError } = await supabase
      .from('transactions')
      .delete()
      .eq('id', transactionId);

    if (deleteError) {
      console.error('Error deleting transaction:', deleteError);
      return res.status(500).json({ message: 'Error deleting transaction', error: deleteError });
    }

    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /transactions/scan:
 *   post:
 *     summary: Scan a receipt image and extract transaction data
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - imageBase64
 *             properties:
 *               imageBase64:
 *                 type: string
 *                 format: byte
 *                 description: Base64 encoded image of the receipt
 *               autoCreate:
 *                 type: boolean
 *                 description: If true, automatically create a transaction with the extracted data
 *                 default: false
 *     responses:
 *       200:
 *         description: Successfully extracted transaction data
 *         content:
 *           application/json:
 *             schema:
 *               oneOf:
 *                 - type: object
 *                   properties:
 *                     transaction:
 *                       type: object
 *                       properties:
 *                         type:
 *                           type: string
 *                           enum: [expense, income, transfer]
 *                         amount:
 *                           type: number
 *                         date:
 *                           type: string
 *                           format: date
 *                         description:
 *                           type: string
 *                         category:
 *                           type: string
 *                         from_account_id:
 *                           type: string
 *                           format: uuid
 *                         to_account_id:
 *                           type: string
 *                           format: uuid
 *                     accounts:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Account'
 *                 - type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: "Transaction created successfully"
 *                     transaction:
 *                       $ref: '#/components/schemas/Transaction'
 *                     autoCreated:
 *                       type: boolean
 *                       example: true
 *       400:
 *         description: Invalid input or image processing error
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
// Scan receipt with OpenAI to extract transaction data
router.post('/scan', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { imageBase64, autoCreate = false } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ message: 'Image data is required' });
    }

    // Get OpenAI API key from environment variables
    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      return res.status(500).json({ message: 'OpenAI API key not configured' });
    }

    // Get user's accounts to help OpenAI make better decisions
    const { data: accounts, error: accountsError } = await supabase
      .from('accounts')
      .select('id, name, type, balance')
      .eq('user_id', userId);

    if (accountsError) {
      console.error('Error fetching accounts:', accountsError);
      return res.status(500).json({ message: 'Error fetching accounts', error: accountsError });
    }

    // Call OpenAI API to analyze the receipt
    const fetch = (await import('node-fetch')).default;
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${openaiApiKey}`
      },
      body: JSON.stringify({
        model: "gpt-4.1-nano",
        messages: [
          {
            role: "system",
            content: `You are a financial assistant that analyzes receipts and extracts transaction data. 
            Extract the following information from the receipt image:
            - Type of transaction (expense or income) (check very carefully every text of the image and decide its an income or expense)
            - Amount
            - Date (in YYYY-MM-DD format, use ${new Date().toISOString().split('T')[0]} if not visible)
            - Description (store/merchant name)
            - Category for expense (must choose from these options: food, shopping, housing, transportation, utilities, entertainment, healthcare, education, personal, other_expense)
            - Category for income (must choose from these options: salary, freelance, investment, gift, other_income)

            
            The user has the following accounts: ${JSON.stringify(accounts)}
            
            Select the most appropriate account for this transaction based on the receipt context and account types.
            The date on the images may be also in dd/mm/yyyy or dd/mm/yy format. you should judge it correctly.. most of the cases the format will be dd/mm/yy or dd/mm/yyyy. but you have to output in YYYY-MM-DD format.
            
            Format your response as a valid JSON object with these fields:
            {
              "type": "expense|income|transfer",
              "amount": number,
              "date": "YYYY-MM-DD",
              "description": "string",
              "category": "string",
              "from_account_id": "string", // ID of the source account
              "to_account_id": "string" // ID of the destination account
            }
            must ready the recipt wisely to judge its an income or expense. receipt can have multiple language. specially focus on english and bangla. 
            when from or to account id is blank, keep it "" dont write "null"
            IMPORTANT: Return ONLY the JSON object without any additional text, markdown formatting, or code blocks.`
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:image/jpeg;base64,${imageBase64}`
                }
              }
            ]
          }
        ],
        max_tokens: 1000
      })
    });

    const data = await response.json();
    
    if (!data.choices || data.choices.length === 0) {
      console.error('OpenAI API error:', data);
      return res.status(500).json({ message: 'Error processing image', error: data });
    }

    // Extract the transaction data from the OpenAI response
    const content = data.choices[0].message.content;
    console.log('OpenAI raw response content:', content);

    let transactionData;
    
    try {
      // Check if the response is a content policy message
      if (content.includes("I'm sorry") || content.includes("I cannot") || content.includes("I can't")) {
        console.error('OpenAI content policy triggered:', content);
        return res.status(400).json({ 
          message: 'The image appears to violate OpenAI content policy or contains unsupported content',
          details: 'Please try a different image that clearly shows a receipt or invoice'
        });
      }
      
      // Extract JSON from the response (it might be wrapped in markdown code blocks)
      let jsonString = content;
      
      // Check if the content contains a markdown code block
      const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonString = codeBlockMatch[1].trim();
      } else {
        // Try to find JSON object directly
        const jsonMatch = content.match(/{[\s\S]*?}/);
        if (jsonMatch) {
          jsonString = jsonMatch[0];
        }
      }
      
      console.log("Extracted JSON string:", jsonString);
      transactionData = JSON.parse(jsonString);
      
      // Log the transaction type for analysis
      console.log(`Transaction type detected: ${transactionData.type}`);
      console.log(`Transaction details: ${JSON.stringify(transactionData, null, 2)}`);
    } catch (error) {
      console.error('Error parsing OpenAI response:', error, content);
      return res.status(500).json({ 
        message: 'Error parsing transaction data', 
        error: error.message, 
        aiResponse: content,
        suggestion: 'Please try a clearer image of a receipt or invoice'
      });
    }

    // If autoCreate is true, create the transaction automatically
    if (autoCreate) {
      try {
        // Validate the transaction data
        if (!transactionData.type || !transactionData.amount || !transactionData.description) {
          return res.status(400).json({ 
            message: 'Incomplete transaction data extracted from receipt',
            transaction: transactionData
          });
        }

        // Create the transaction in the database
        const { data: newTransaction, error: insertError } = await supabase
          .from('transactions')
          .insert({
            user_id: userId,
            type: transactionData.type,
            amount: transactionData.amount,
            date: transactionData.date || new Date().toISOString().split('T')[0],
            description: transactionData.description,
            category: transactionData.category,
            from_account_id: transactionData.from_account_id === "" ? null : transactionData.from_account_id,
            to_account_id: transactionData.to_account_id === "" ? null : transactionData.to_account_id
          })
          .select()
          .single();

        if (insertError) {
          console.error('Error creating transaction:', insertError);
          return res.status(500).json({ 
            message: 'Error creating transaction', 
            error: insertError,
            transaction: transactionData
          });
        }

        // Update account balances
        if (transactionData.from_account_id && transactionData.from_account_id !== '') {
          // For expenses and transfers, deduct from source account
          await supabase.rpc('decrease_account_balance', {
            p_account_id: transactionData.from_account_id,
            p_amount: transactionData.amount
          });
        }

        if (transactionData.to_account_id && transactionData.to_account_id !== '') {
          // For income and transfers, add to destination account
          await supabase.rpc('increase_account_balance', {
            p_account_id: transactionData.to_account_id,
            p_amount: transactionData.amount
          });
        }

        // If it's an expense with a category, update budget spent amounts
        if (transactionData.type === 'expense' && transactionData.category) {
          await updateBudgetSpentAmounts(userId, transactionData.category, transactionData.amount);
        }

        return res.json({
          message: 'Transaction created successfully',
          transaction: newTransaction,
          autoCreated: true
        });
      } catch (error) {
        console.error('Error auto-creating transaction:', error);
        return res.status(500).json({ 
          message: 'Error creating transaction automatically', 
          error: error.message,
          transaction: transactionData
        });
      }
    }

    // If not autoCreate, just return the extracted data (original behavior)
    res.json({ 
      transaction: transactionData,
      accounts: accounts
    });
  } catch (error) {
    console.error('Scan receipt error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 