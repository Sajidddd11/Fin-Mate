const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');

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
      .order('date', { ascending: false });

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
        .order('date', { ascending: false });

      if (receivedError) {
        console.error('Error fetching received transactions:', receivedError);
        return res.status(500).json({ message: 'Error fetching received transactions', error: receivedError });
      }

      receivedTransactions = received || [];
    }

    // Combine both sets of transactions
    const allTransactions = [...transactions, ...receivedTransactions];
    
    // Sort by date (newest first)
    allTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json(allTransactions);
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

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

module.exports = router; 