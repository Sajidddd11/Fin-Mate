/**
 * House Expense Service
 * Handles all business logic related to house expenses
 */
class HouseExpenseService {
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
   * Get all expenses for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of expenses
   */
  async getExpenses(houseId) {
    try {
      const { data, error } = await this.supabase
        .from('house_expenses')
        .select(`
          *,
          creator:created_by(id, name, email),
          approver:approved_by(id, name, email)
        `)
        .eq('house_id', houseId)
        .order('expense_date', { ascending: false });

      if (error) {
        throw { status: 500, message: 'Failed to fetch expenses', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in getExpenses:', error);
      throw error;
    }
  }

  /**
   * Create a new expense
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {Object} expenseData - Expense data
   * @returns {Promise<Object>} - Created expense
   */
  async createExpense(houseId, userId, expenseData) {
    try {
      const { amount, description, is_meal, expense_date } = expenseData;

      // Validate required fields
      if (!amount || amount <= 0) {
        throw { status: 400, message: 'Valid amount is required' };
      }

      // Check if user is a member and get admin status
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('is_admin')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .single();

      if (membershipError || !membership) {
        throw { status: 403, message: 'You are not a member of this house' };
      }

      // Check if user is admin
      const isAdmin = membership.is_admin || false;

      // Create expense (auto-approve if created by admin)
      const { data, error } = await this.supabase
        .from('house_expenses')
        .insert([{
          house_id: houseId,
          created_by: userId,
          amount,
          description: description || '',
          is_meal: is_meal || false,
          expense_date: expense_date || new Date().toISOString().split('T')[0],
          is_approved: isAdmin,
          approved_by: isAdmin ? userId : null,
          approved_at: isAdmin ? new Date().toISOString() : null
        }])
        .select()
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to create expense', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in createExpense:', error);
      throw error;
    }
  }

  /**
   * Update an expense
   * @param {string} houseId - House ID
   * @param {string} expenseId - Expense ID
   * @param {string} userId - User ID
   * @param {Object} expenseData - Expense data
   * @returns {Promise<Object>} - Updated expense
   */
  async updateExpense(houseId, expenseId, userId, expenseData) {
    try {
      const { amount, description, is_meal, expense_date } = expenseData;

      // Get the expense
      const { data: expense, error: expenseError } = await this.supabase
        .from('house_expenses')
        .select('*')
        .eq('id', expenseId)
        .eq('house_id', houseId)
        .single();

      if (expenseError || !expense) {
        throw { status: 404, message: 'Expense not found' };
      }

      // Check if user is the creator and expense is not approved
      if (expense.created_by !== userId || expense.is_approved) {
        throw { status: 403, message: 'You can only update your own unapproved expenses' };
      }

      // Update expense
      const { data, error } = await this.supabase
        .from('house_expenses')
        .update({
          amount: amount || expense.amount,
          description: description !== undefined ? description : expense.description,
          is_meal: is_meal !== undefined ? is_meal : expense.is_meal,
          expense_date: expense_date || expense.expense_date,
          updated_at: new Date().toISOString()
        })
        .eq('id', expenseId)
        .select()
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to update expense', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in updateExpense:', error);
      throw error;
    }
  }

  /**
   * Delete an expense
   * @param {string} houseId - House ID
   * @param {string} expenseId - Expense ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Result
   */
  async deleteExpense(houseId, expenseId, userId) {
    try {
      // Get the expense
      const { data: expense, error: expenseError } = await this.supabase
        .from('house_expenses')
        .select('*')
        .eq('id', expenseId)
        .eq('house_id', houseId)
        .single();

      if (expenseError || !expense) {
        throw { status: 404, message: 'Expense not found' };
      }

      let canDelete = false;

      // Check if user is the creator and expense is not approved
      if (expense.created_by === userId && !expense.is_approved) {
        canDelete = true;
      } else {
        // Check if user is admin
        const { data: membership } = await this.supabase
          .from('house_members')
          .select('*')
          .eq('house_id', houseId)
          .eq('user_id', userId)
          .eq('is_admin', true)
          .single();

        if (membership) {
          canDelete = true;
        }
      }

      if (!canDelete) {
        throw { status: 403, message: 'You can only delete your own unapproved expenses or must be an admin' };
      }

      // Delete expense
      const { error: deleteError } = await this.supabase
        .from('house_expenses')
        .delete()
        .eq('id', expenseId);

      if (deleteError) {
        throw { status: 500, message: 'Failed to delete expense', details: deleteError };
      }

      return { message: 'Expense deleted successfully' };
    } catch (error) {
      console.error('Error in deleteExpense:', error);
      throw error;
    }
  }

  /**
   * Approve an expense
   * @param {string} houseId - House ID
   * @param {string} expenseId - Expense ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Approved expense
   */
  async approveExpense(houseId, expenseId, userId) {
    try {
      // Check if user is admin of this house
      const isAdmin = await this.isHouseAdmin(houseId, userId);
      if (!isAdmin) {
        throw { status: 403, message: 'You must be a house admin to approve expenses' };
      }

      // Get the expense
      const { data: expense, error: expenseError } = await this.supabase
        .from('house_expenses')
        .select('*')
        .eq('id', expenseId)
        .eq('house_id', houseId)
        .single();

      if (expenseError || !expense) {
        throw { status: 404, message: 'Expense not found' };
      }

      if (expense.is_approved) {
        throw { status: 400, message: 'Expense is already approved' };
      }

      // Approve expense
      const { data, error } = await this.supabase
        .from('house_expenses')
        .update({
          is_approved: true,
          approved_by: userId,
          approved_at: new Date().toISOString()
        })
        .eq('id', expenseId)
        .select()
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to approve expense', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in approveExpense:', error);
      throw error;
    }
  }
}

module.exports = { HouseExpenseService }; 