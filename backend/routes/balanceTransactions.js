const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');

// Get balance transactions for a house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { userId: targetUserId } = req.query;
    const userId = req.user.id;

    // Check if user is a member of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Build query
    let query = supabase
      .from('balance_transactions')
      .select(`
        *,
        user:user_id(id, name, email),
        creator:created_by(id, name, email)
      `)
      .eq('house_id', houseId)
      .order('created_at', { ascending: false });

    // Filter by user if provided
    if (targetUserId) {
      query = query.eq('user_id', targetUserId);
    }

    // Execute query
    const { data: transactions, error: transactionsError } = await query;

    if (transactionsError) {
      console.error('Error fetching balance transactions:', transactionsError);
      return res.status(500).json({ message: 'Failed to fetch balance transactions', error: transactionsError });
    }

    res.json(transactions);
  } catch (error) {
    console.error('Error in get balance transactions:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add a balance transaction (admin only)
router.post('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { user_id, amount, description, transaction_type } = req.body;
    const userId = req.user.id;

    // Validate required fields
    if (!user_id || !amount || !transaction_type) {
      return res.status(400).json({ message: 'User ID, amount, and transaction type are required' });
    }

    // Validate transaction type
    if (!['expense', 'payment', 'adjustment'].includes(transaction_type)) {
      return res.status(400).json({ message: 'Invalid transaction type' });
    }

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You must be a house admin to add balance transactions' });
    }

    // Check if target user is a member of the house
    const { data: targetMembership, error: targetError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', user_id)
      .single();

    if (targetError || !targetMembership) {
      return res.status(404).json({ message: 'Target user is not a member of this house' });
    }

    // Create transaction
    const { data: transaction, error: transactionError } = await supabase
      .from('balance_transactions')
      .insert([{
        house_id: houseId,
        user_id,
        amount,
        description: description || '',
        created_by: userId,
        transaction_type
      }])
      .select()
      .single();

    if (transactionError) {
      console.error('Error creating balance transaction:', transactionError);
      return res.status(500).json({ message: 'Failed to create balance transaction', error: transactionError });
    }

    // Update member balance
    let newBalance = parseFloat(targetMembership.balance);
    if (transaction_type === 'expense' || transaction_type === 'payment') {
      newBalance += parseFloat(amount);
    } else if (transaction_type === 'adjustment') {
      newBalance = parseFloat(amount);
    }

    const { error: updateError } = await supabase
      .from('house_members')
      .update({ balance: newBalance })
      .eq('house_id', houseId)
      .eq('user_id', user_id);

    if (updateError) {
      console.error('Error updating member balance:', updateError);
      // Try to delete the transaction if balance update fails
      await supabase.from('balance_transactions').delete().eq('id', transaction.id);
      return res.status(500).json({ message: 'Failed to update member balance', error: updateError });
    }

    res.status(201).json({
      ...transaction,
      new_balance: newBalance
    });
  } catch (error) {
    console.error('Error in add balance transaction:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a balance transaction (admin only)
router.delete('/:houseId/transaction/:transactionId', auth, async (req, res) => {
  try {
    const { houseId, transactionId } = req.params;
    const userId = req.user.id;

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You must be a house admin to delete balance transactions' });
    }

    // Get the transaction
    const { data: transaction, error: transactionError } = await supabase
      .from('balance_transactions')
      .select('*')
      .eq('id', transactionId)
      .eq('house_id', houseId)
      .single();

    if (transactionError || !transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Get current member balance
    const { data: targetMembership, error: targetError } = await supabase
      .from('house_members')
      .select('balance')
      .eq('house_id', houseId)
      .eq('user_id', transaction.user_id)
      .single();

    if (targetError || !targetMembership) {
      return res.status(404).json({ message: 'Member not found' });
    }

    // Calculate new balance by reversing the transaction
    let newBalance = parseFloat(targetMembership.balance);
    if (transaction.transaction_type === 'expense' || transaction.transaction_type === 'payment') {
      newBalance -= parseFloat(transaction.amount);
    } else if (transaction.transaction_type === 'adjustment') {
      // For adjustments, we can't easily reverse, so we'll need admin to create a new adjustment
      return res.status(400).json({ 
        message: 'Cannot delete adjustment transactions. Create a new adjustment instead.' 
      });
    }

    // Delete transaction
    const { error: deleteError } = await supabase
      .from('balance_transactions')
      .delete()
      .eq('id', transactionId);

    if (deleteError) {
      console.error('Error deleting balance transaction:', deleteError);
      return res.status(500).json({ message: 'Failed to delete balance transaction', error: deleteError });
    }

    // Update member balance
    const { error: updateError } = await supabase
      .from('house_members')
      .update({ balance: newBalance })
      .eq('house_id', houseId)
      .eq('user_id', transaction.user_id);

    if (updateError) {
      console.error('Error updating member balance:', updateError);
      return res.status(500).json({ message: 'Transaction deleted but failed to update balance', error: updateError });
    }

    res.json({ 
      message: 'Balance transaction deleted successfully',
      new_balance: newBalance
    });
  } catch (error) {
    console.error('Error in delete balance transaction:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get balance summary for a house
router.get('/:houseId/summary', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const { forceRecalculate } = req.query;
    
    console.log(`Fetching balance summary for house: ${houseId}, user: ${userId}, forceRecalculate: ${forceRecalculate}`);

    // Check if user is a member of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      console.error('Membership error:', membershipError);
      return res.status(403).json({ message: 'You are not a member of this house' });
    }
    
    // Force recalculation if requested
    if (forceRecalculate === 'true') {
      console.log('Force recalculating balances before returning summary');
      await recalculateHouseBalances(houseId);
    }

    // Get all house members with balances - using ORDER BY to ensure consistent results
    const { data: members, error: membersError } = await supabase
      .from('house_members')
      .select(`
        id,
        user_id,
        balance,
        users:user_id(name, email)
      `)
      .eq('house_id', houseId)
      .order('user_id'); // Ensure consistent ordering

    if (membersError) {
      console.error('Error fetching house members:', membersError);
      return res.status(500).json({ message: 'Failed to fetch house members', error: membersError });
    }
    
    console.log('Raw member data from database:', members);

    // Calculate total house balance
    const totalBalance = members.reduce((sum, member) => {
      const bal = parseFloat(member.balance || 0);
      return sum + bal;
    }, 0);

    // IMPORTANT: Format member data without manipulating balances
    const memberBalances = members.map(member => {
      const formattedBalance = {
        user_id: member.user_id,
        name: member.users ? member.users.name : 'Unknown',
        email: member.users ? member.users.email : '',
        balance: parseFloat(member.balance || 0), // Ensure we handle null values
        is_current_user: member.user_id === userId  // Add flag for current user
      };
      console.log(`Formatted balance for ${formattedBalance.name}:`, formattedBalance.balance);
      return formattedBalance;
    });

    // Create a detailed version with raw data for verification
    const detailedBalances = members.map(member => {
      return {
        user_id: member.user_id,
        name: member.users ? member.users.name : 'Unknown',
        email: member.users ? member.users.email : '',
        balance: parseFloat(member.balance || 0),
        balance_raw: member.balance, // Include the raw balance from database
        is_current_user: member.user_id === userId
      };
    });

    // Calculate who owes whom
    const settlements = calculateSettlements(memberBalances);

    console.log(`Sending balance data. Total balance: ${totalBalance}`);

    res.json({
      total_balance: totalBalance,
      member_balances: memberBalances,
      detailed_balances: detailedBalances,
      settlements
    });
  } catch (error) {
    console.error('Error in balance summary:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Recalculate all balances in a house (admin only)
router.post('/:houseId/recalculate', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    console.log(`Starting balance recalculation for house ${houseId} by user ${userId}`);

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      console.error('Admin check failed:', membershipError);
      return res.status(403).json({ message: 'You must be a house admin to recalculate balances' });
    }

    // Get all members
    const { data: members, error: membersError } = await supabase
      .from('house_members')
      .select('id, user_id')
      .eq('house_id', houseId);

    if (membersError) {
      console.error('Error fetching house members:', membersError);
      return res.status(500).json({ message: 'Failed to fetch house members', error: membersError });
    }

    console.log(`Found ${members.length} members. Resetting all balances to zero.`);

    // Reset all balances to zero
    for (const member of members) {
      const { error: resetError } = await supabase
        .from('house_members')
        .update({ balance: 0 })
        .eq('id', member.id);
        
      if (resetError) {
        console.error(`Error resetting balance for member ${member.user_id}:`, resetError);
      }
    }

    // Get all approved expenses
    const { data: expenses, error: expensesError } = await supabase
      .from('house_expenses')
      .select('*')
      .eq('house_id', houseId)
      .eq('is_approved', true)
      .order('created_at', { ascending: true });

    if (expensesError) {
      console.error('Error fetching expenses:', expensesError);
      return res.status(500).json({ message: 'Failed to fetch expenses', error: expensesError });
    }

    console.log(`Processing ${expenses.length} expenses`);

    // Process all expenses using the new, simplified approach
    for (const expense of expenses) {
      const memberCount = members.length;
      const expenseAmount = parseFloat(expense.amount);
      const sharePerMember = expenseAmount / memberCount;
      
      console.log(`Expense: $${expenseAmount}, Share per member: $${sharePerMember}`);
      
      // Calculate net amount for the creator (total - their share)
      const creatorNetAmount = expenseAmount - sharePerMember;
      
      // Credit the expense creator with the net amount
      let { data: creator } = await supabase
        .from('house_members')
        .select('balance')
        .eq('house_id', houseId)
        .eq('user_id', expense.created_by)
        .single();
      
      if (creator) {
        const newCreatorBalance = parseFloat(creator.balance || 0) + creatorNetAmount;
        console.log(`Crediting ${expense.created_by} with $${creatorNetAmount}, new balance: $${newCreatorBalance}`);
        
        const { error: updateCreatorError } = await supabase
          .from('house_members')
          .update({ balance: newCreatorBalance })
          .eq('house_id', houseId)
          .eq('user_id', expense.created_by);
          
        if (updateCreatorError) {
          console.error(`Error updating creator balance:`, updateCreatorError);
        }
      }
      
      // Debit each other member with their share
      for (const member of members) {
        if (member.user_id !== expense.created_by) {
          let { data: memberData } = await supabase
            .from('house_members')
            .select('balance')
            .eq('id', member.id)
            .single();
          
          if (memberData) {
            const newBalance = parseFloat(memberData.balance || 0) - sharePerMember;
            console.log(`Debiting ${member.user_id} with $${sharePerMember}, new balance: $${newBalance}`);
            
            const { error: updateMemberError } = await supabase
              .from('house_members')
              .update({ balance: newBalance })
              .eq('id', member.id);
              
            if (updateMemberError) {
              console.error(`Error updating member balance:`, updateMemberError);
            }
          }
        }
      }
    }

    // Force a small delay to ensure all database writes have completed
    await new Promise(resolve => setTimeout(resolve, 500));
    
    // Get updated balances - force fresh data
    console.log('Fetching updated balances');
    const { data: updatedMembers, error: updatedError } = await supabase
      .from('house_members')
      .select(`
        id,
        user_id,
        balance,
        users:user_id(name, email)
      `)
      .eq('house_id', houseId);

    if (updatedError) {
      console.error('Error fetching updated balances:', updatedError);
      return res.status(500).json({ message: 'Error fetching updated balances', error: updatedError });
    }
    
    const formattedMembers = updatedMembers.map(m => ({
      id: m.id,
      user_id: m.user_id,
      name: m.users?.name || 'Unknown',
      balance: parseFloat(m.balance || 0)
    }));
    
    console.log('Recalculation complete. Updated balances:', formattedMembers);

    res.json({
      message: 'House balances recalculated successfully',
      members: formattedMembers
    });
  } catch (error) {
    console.error('Error in recalculate balances:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Helper function to calculate settlements between members
function calculateSettlements(memberBalances) {
  // Separate positive and negative balances
  const positiveBalances = memberBalances
    .filter(m => m.balance > 0)
    .sort((a, b) => b.balance - a.balance);
  
  const negativeBalances = memberBalances
    .filter(m => m.balance < 0)
    .map(m => ({ ...m, balance: Math.abs(m.balance) }))
    .sort((a, b) => b.balance - a.balance);

  const settlements = [];

  // Calculate settlements
  while (positiveBalances.length > 0 && negativeBalances.length > 0) {
    const creditor = positiveBalances[0];
    const debtor = negativeBalances[0];
    
    const amount = Math.min(creditor.balance, debtor.balance);
    
    settlements.push({
      from: debtor.user_id,
      from_name: debtor.name,
      to: creditor.user_id,
      to_name: creditor.name,
      amount: parseFloat(amount.toFixed(2))
    });
    
    creditor.balance -= amount;
    debtor.balance -= amount;
    
    if (creditor.balance < 0.01) positiveBalances.shift();
    if (debtor.balance < 0.01) negativeBalances.shift();
  }
  
  return settlements;
}

// Helper function to recalculate house balances
async function recalculateHouseBalances(houseId) {
  console.log(`Recalculating balances for house ${houseId}`);
  
  // Get all members
  const { data: members, error: membersError } = await supabase
    .from('house_members')
    .select('id, user_id')
    .eq('house_id', houseId);

  if (membersError || !members) {
    console.error('Error getting members for recalculation:', membersError);
    throw new Error('Failed to get members for recalculation');
  }

  // Reset all balances to zero
  for (const member of members) {
    await supabase
      .from('house_members')
      .update({ balance: 0 })
      .eq('id', member.id);
  }

  // Get all approved expenses
  const { data: expenses, error: expensesError } = await supabase
    .from('house_expenses')
    .select('*')
    .eq('house_id', houseId)
    .eq('is_approved', true)
    .order('created_at', { ascending: true });

  if (expensesError) {
    console.error('Error fetching expenses for recalculation:', expensesError);
    throw new Error('Failed to fetch expenses for recalculation');
  }

  console.log(`Processing ${expenses.length} expenses for recalculation`);

  // Get house settings for meal factors
  const { data: settings } = await supabase
    .from('house_settings')
    .select('*')
    .eq('house_id', houseId)
    .single();

  const breakfastFactor = settings ? settings.breakfast_factor : 1.0;
  const lunchFactor = settings ? settings.lunch_factor : 1.0;
  const dinnerFactor = settings ? settings.dinner_factor : 1.0;

  // Process all expenses
  for (const expense of expenses) {
    const memberCount = members.length;
    const expenseAmount = parseFloat(expense.amount);
    
    if (expense.is_meal) {
      // This is a meal expense - distribute based on attendance
      console.log(`Processing meal expense: $${expenseAmount}`);
      
      // Set date range for the expense month
      const expenseDate = new Date(expense.expense_date);
      const startDate = new Date(expenseDate.getFullYear(), expenseDate.getMonth(), 1);
      const endDate = new Date(expenseDate.getFullYear(), expenseDate.getMonth() + 1, 0);
      
      // Format dates for Supabase query
      const startDateStr = startDate.toISOString().split('T')[0];
      const endDateStr = endDate.toISOString().split('T')[0];
      
      // Get meal attendance for the month
      const { data: attendance } = await supabase
        .from('meal_attendance')
        .select('*')
        .eq('house_id', houseId)
        .gte('meal_date', startDateStr)
        .lte('meal_date', endDateStr);
      
      // Calculate meal units for each member
      const memberMealUnits = {};
      let totalMealUnits = 0;
      
      // Initialize meal units
      members.forEach(member => {
        memberMealUnits[member.user_id] = 0;
      });
      
      // Calculate meal units from attendance
      if (attendance && attendance.length > 0) {
        attendance.forEach(record => {
          if (memberMealUnits[record.user_id] !== undefined) {
            let recordUnits = 0;
            if (record.breakfast) recordUnits += breakfastFactor;
            if (record.lunch) recordUnits += lunchFactor;
            if (record.dinner) recordUnits += dinnerFactor;
            
            memberMealUnits[record.user_id] += recordUnits;
            totalMealUnits += recordUnits;
          }
        });
      }
      
      // Calculate meal cost per unit (protect against division by zero)
      const mealCostPerUnit = totalMealUnits > 0 ? expenseAmount / totalMealUnits : expenseAmount / memberCount;
      
      // Calculate creator's net amount
      const creatorShare = memberMealUnits[expense.created_by] * mealCostPerUnit || expenseAmount / memberCount;
      const creatorNetAmount = expenseAmount - creatorShare;
      
      console.log(`Meal expense distribution: Total units: ${totalMealUnits}, Cost per unit: $${mealCostPerUnit}`);
      console.log(`Creator (${expense.created_by}) share: $${creatorShare}, Net credit: $${creatorNetAmount}`);
      
      // Credit the expense creator with the net amount
      let { data: creator } = await supabase
        .from('house_members')
        .select('balance')
        .eq('house_id', houseId)
        .eq('user_id', expense.created_by)
        .single();
      
      if (creator) {
        const newCreatorBalance = parseFloat(creator.balance || 0) + creatorNetAmount;
        await supabase
          .from('house_members')
          .update({ balance: newCreatorBalance })
          .eq('house_id', houseId)
          .eq('user_id', expense.created_by);
      }
      
      // Debit each other member with their share based on meal units
      for (const member of members) {
        if (member.user_id !== expense.created_by) {
          const memberUnits = memberMealUnits[member.user_id] || 0;
          const memberShare = memberUnits > 0 ? memberUnits * mealCostPerUnit : expenseAmount / memberCount;
          
          console.log(`Member ${member.user_id} units: ${memberUnits}, Share: $${memberShare}`);
          
          let { data: memberData } = await supabase
            .from('house_members')
            .select('balance')
            .eq('id', member.id)
            .single();
          
          if (memberData) {
            const newBalance = parseFloat(memberData.balance || 0) - memberShare;
            await supabase
              .from('house_members')
              .update({ balance: newBalance })
              .eq('id', member.id);
          }
        }
      }
    } else {
      // This is a regular non-meal expense - divide equally
      console.log(`Processing regular expense: $${expenseAmount}`);
      const sharePerMember = expenseAmount / memberCount;
      
      // Calculate net amount for the creator (total - their share)
      const creatorNetAmount = expenseAmount - sharePerMember;
      
      // Credit the expense creator with the net amount
      let { data: creator } = await supabase
        .from('house_members')
        .select('balance')
        .eq('house_id', houseId)
        .eq('user_id', expense.created_by)
        .single();
      
      if (creator) {
        const newCreatorBalance = parseFloat(creator.balance || 0) + creatorNetAmount;
        await supabase
          .from('house_members')
          .update({ balance: newCreatorBalance })
          .eq('house_id', houseId)
          .eq('user_id', expense.created_by);
      }
      
      // Debit each other member with their share
      for (const member of members) {
        if (member.user_id !== expense.created_by) {
          let { data: memberData } = await supabase
            .from('house_members')
            .select('balance')
            .eq('id', member.id)
            .single();
          
          if (memberData) {
            const newBalance = parseFloat(memberData.balance || 0) - sharePerMember;
            await supabase
              .from('house_members')
              .update({ balance: newBalance })
              .eq('id', member.id);
          }
        }
      }
    }
  }
  
  console.log('House balance recalculation completed');
}

module.exports = {
  router,
  recalculateHouseBalances
}; 