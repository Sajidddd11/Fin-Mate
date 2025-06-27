/**
 * Balance Service
 * Handles all business logic related to house balances and transactions
 */
class BalanceService {
  constructor(supabase) {
    this.supabase = supabase;
  }

  /**
   * Check if a user is a member of a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} - True if user is a member
   */
  async isHouseMember(houseId, userId) {
    try {
      const { data, error } = await this.supabase
        .from('house_members')
        .select('id')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .single();

      return !error && !!data;
    } catch (error) {
      console.error('Error checking house membership:', error);
      return false;
    }
  }

  /**
   * Check if a user is an admin of a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<boolean>} - True if user is an admin
   */
  async isHouseAdmin(houseId, userId) {
    try {
      const { data, error } = await this.supabase
        .from('house_members')
        .select('id')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      return !error && !!data;
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  }

  /**
   * Get expense transactions for a house
   * @param {string} houseId - House ID
   * @param {string} [userId] - Optional user ID to filter by
   * @returns {Promise<Array>} - List of transactions
   */
  async getTransactions(houseId, userId = null) {
    try {
      // Build query for expense transactions
      let query = this.supabase
        .from('house_expense_transactions')
        .select(`
          *,
          creator:created_by(id, name, email)
        `)
        .eq('house_id', houseId)
        .order('created_at', { ascending: false });

      // Filter by user if provided
      if (userId) {
        query = query.eq('created_by', userId);
      }

      // Execute query
      const { data, error } = await query;

      if (error) {
        throw { status: 500, message: 'Failed to fetch transactions', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in getTransactions:', error);
      throw error;
    }
  }

  /**
   * Create an expense transaction
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {number} amount - Transaction amount
   * @param {string} description - Transaction description
   * @param {boolean} isMeal - Whether this is a meal expense
   * @returns {Promise<Object>} - Created transaction
   */
  async createExpenseTransaction(houseId, userId, amount, description, isMeal = false) {
    try {
      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      // Create expense transaction
      const { data, error } = await this.supabase
        .from('house_expense_transactions')
        .insert([{
          house_id: houseId,
          created_by: userId,
          amount,
          description: description || '',
          is_meal: isMeal || false,
          expense_date: new Date().toISOString().split('T')[0]
        }])
        .select(`
          *,
          creator:created_by(id, name, email)
        `)
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to create expense transaction', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in createExpenseTransaction:', error);
      throw error;
    }
  }

  /**
   * Delete an expense transaction
   * @param {string} houseId - House ID
   * @param {string} expenseId - Expense transaction ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Result
   */
  async deleteExpenseTransaction(houseId, expenseId, userId) {
    try {
      // Get the expense transaction
      const { data: expense, error: expenseError } = await this.supabase
        .from('house_expense_transactions')
        .select('*')
        .eq('id', expenseId)
        .eq('house_id', houseId)
        .single();

      if (expenseError || !expense) {
        throw { status: 404, message: 'Expense transaction not found' };
      }

      // Check if user is the creator or an admin
      if (expense.created_by !== userId) {
        const isAdmin = await this.isHouseAdmin(houseId, userId);
        if (!isAdmin) {
          throw { status: 403, message: 'You can only delete your own expense transactions' };
        }
      }

      // Delete expense transaction
      const { error: deleteError } = await this.supabase
        .from('house_expense_transactions')
        .delete()
        .eq('id', expenseId);

      if (deleteError) {
        throw { status: 500, message: 'Failed to delete expense transaction', details: deleteError };
      }

      return { message: 'Expense transaction deleted successfully' };
    } catch (error) {
      console.error('Error in deleteExpenseTransaction:', error);
      throw error;
    }
  }

  /**
   * Get balance summary for a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID of the requester
   * @param {boolean} forceRecalculate - Whether to force recalculation (ignored in ledger system)
   * @returns {Promise<Object>} - Balance summary
   */
  async getBalanceSummary(houseId, userId, forceRecalculate = false) {
    try {
      console.log(`Fetching balance summary for house: ${houseId}, user: ${userId}, forceRecalculate: ${forceRecalculate}`);
      
      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      // Try to get member balances using the database function
      let memberBalances = [];
      try {
        const { data, error } = await this.supabase
          .rpc('get_house_member_balances', { house_id_param: houseId });

        if (error) {
          console.error('Error calling get_house_member_balances:', error);
          throw error;
        }
        
        memberBalances = data || [];
      } catch (functionError) {
        console.error('Function error, falling back to manual calculation:', functionError);
        
        // Fallback: Calculate balances manually using a direct SQL query with explicit table references
        const { data: members, error: membersError } = await this.supabase
          .from('house_members')
          .select('id, user_id, balance')
          .eq('house_id', houseId);
          
        if (membersError) {
          console.error('Error fetching house members:', membersError);
          throw { status: 500, message: 'Failed to fetch house members', details: membersError };
        }
        
        memberBalances = members.map(m => ({
          user_id: m.user_id,
          balance: parseFloat(m.balance || 0)
        }));
        
        // Try to get transactions from ledger_transactions if available
        try {
          const { data: transactions, error: txError } = await this.supabase
            .from('ledger_transactions')
            .select('*')
            .eq('house_id', houseId);
            
          if (!txError && transactions && transactions.length > 0) {
            // Update balances based on ledger transactions
            transactions.forEach(tx => {
              if (tx.type === 'expense') {
                // Expense: creator paid
                const creatorIndex = memberBalances.findIndex(m => m.user_id === tx.from_user_id);
                if (creatorIndex >= 0) {
                  memberBalances[creatorIndex].balance += parseFloat(tx.amount);
                }
              } else if (tx.type === 'income') {
                // Income: recipient received
                const recipientIndex = memberBalances.findIndex(m => m.user_id === tx.to_user_id);
                if (recipientIndex >= 0) {
                  memberBalances[recipientIndex].balance -= parseFloat(tx.amount);
                }
              } else if (tx.type === 'transfer') {
                // Transfer: from user to to user
                const fromIndex = memberBalances.findIndex(m => m.user_id === tx.from_user_id);
                const toIndex = memberBalances.findIndex(m => m.user_id === tx.to_user_id);
                
                if (fromIndex >= 0) {
                  memberBalances[fromIndex].balance += parseFloat(tx.amount);
                }
                
                if (toIndex >= 0) {
                  memberBalances[toIndex].balance -= parseFloat(tx.amount);
                }
              }
            });
          }
        } catch (txError) {
          console.error('Error fetching ledger transactions:', txError);
        }
        
        // Fallback to house_expense_transactions if needed
        try {
          const { data: expenses, error: expError } = await this.supabase
            .from('house_expense_transactions')
            .select('*')
            .eq('house_id', houseId);
            
          if (!expError && expenses && expenses.length > 0) {
            // Simple calculation: creator gets credit, others pay equal shares
            expenses.forEach(expense => {
              const creatorIndex = memberBalances.findIndex(m => m.user_id === expense.created_by);
              if (creatorIndex >= 0) {
                memberBalances[creatorIndex].balance += parseFloat(expense.amount);
              }
              
              // Distribute expense equally among all members
              const shareAmount = parseFloat(expense.amount) / memberBalances.length;
              memberBalances.forEach((member, idx) => {
                memberBalances[idx].balance -= shareAmount;
              });
            });
          }
        } catch (expError) {
          console.error('Error fetching house expenses:', expError);
        }
      }

      // Get user details
      const { data: users, error: usersError } = await this.supabase
        .from('users')
        .select('id, name, email')
        .in('id', memberBalances.map(m => m.user_id));

      if (usersError) {
        throw { status: 500, message: 'Failed to fetch user details', details: usersError };
      }

      // Create a map of user details
      const userMap = {};
      users.forEach(user => {
        userMap[user.id] = user;
      });

      // Format member balances
      const formattedBalances = memberBalances.map(member => {
        const user = userMap[member.user_id] || {};
        return {
          user_id: member.user_id,
          name: user.name || 'Unknown',
          email: user.email || '',
          balance: parseFloat(member.balance || 0)
        };
      });

      // Calculate total house balance
      const totalBalance = formattedBalances.reduce((sum, member) => {
        return sum + member.balance;
      }, 0);

      // Try to get settlements
      let settlements = [];
      try {
        settlements = await this.getSettlements(houseId);
      } catch (settlementError) {
        console.error('Error getting settlements, using empty array:', settlementError);
      }

      console.log(`Sending balance data. Total balance: ${totalBalance}`);

      return {
        total_balance: totalBalance,
        member_balances: formattedBalances,
        settlements,
        detailed_balances: memberBalances // Include detailed balances for debugging
      };
    } catch (error) {
      console.error('Error in getBalanceSummary:', error);
      throw error;
    }
  }

  /**
   * Get settlements for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of settlements
   */
  async getSettlements(houseId) {
    try {
      // Call the database function to get settlements
      let settlements = [];
      try {
        const { data, error } = await this.supabase
          .rpc('calculate_settlements', { house_id_param: houseId });

        if (error) {
          console.error('Error calling calculate_settlements:', error);
          throw error;
        }
        
        settlements = data || [];
      } catch (functionError) {
        console.error('Function error, falling back to manual calculation:', functionError);
        return []; // Return empty settlements for now
      }

      // Get user details
      const userIds = new Set();
      settlements.forEach(s => {
        userIds.add(s.from_user_id);
        userIds.add(s.to_user_id);
      });

      if (userIds.size === 0) {
        return [];
      }

      const { data: users, error: usersError } = await this.supabase
        .from('users')
        .select('id, name, email')
        .in('id', Array.from(userIds));

      if (usersError) {
        throw { status: 500, message: 'Failed to fetch user details', details: usersError };
      }

      // Create a map of user details
      const userMap = {};
      users.forEach(user => {
        userMap[user.id] = user;
      });

      // Format settlements with user names
      return settlements.map(s => {
        const fromUser = userMap[s.from_user_id] || {};
        const toUser = userMap[s.to_user_id] || {};
        return {
          from: s.from_user_id,
          from_name: fromUser.name || 'Unknown',
          to: s.to_user_id,
          to_name: toUser.name || 'Unknown',
          amount: parseFloat(s.amount)
        };
      });
    } catch (error) {
      console.error('Error in getSettlements:', error);
      throw error;
    }
  }

  /**
   * Recalculate balances is a no-op in the ledger system
   * @param {string} houseId - House ID
   * @returns {Promise<Object>} - Result
   */
  async recalculateBalances(houseId) {
    // In the ledger system, balances are always calculated on-demand
    // This method exists for backward compatibility
    return { message: 'Balances are calculated on-demand in the ledger system' };
  }
}

module.exports = { BalanceService }; 