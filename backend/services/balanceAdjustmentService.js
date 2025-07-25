/**
 * Balance Adjustment Service
 * Handles all business logic related to manual balance adjustments
 */
class BalanceAdjustmentService {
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
   * Get all balance adjustments for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of balance adjustments
   */
  async getBalanceAdjustments(houseId) {
    try {
      const { data, error } = await this.supabase
        .from('balance_adjustments')
        .select(`
          *,
          user:user_id(id, name, email),
          admin:created_by(id, name, email)
        `)
        .eq('house_id', houseId)
        .order('created_at', { ascending: false });

      if (error) {
        throw { status: 500, message: 'Failed to fetch balance adjustments', details: error };
      }

      return data || [];
    } catch (error) {
      console.error('Error in getBalanceAdjustments:', error);
      throw error;
    }
  }

  /**
   * Add balance to a user
   * @param {string} houseId - House ID
   * @param {string} adminId - Admin user ID
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to add
   * @param {string} description - Description
   * @returns {Promise<Object>} - Created adjustment
   */
  async addBalance(houseId, adminId, userId, amount, description) {
    try {
      // Check if admin is an admin of this house
      const isAdmin = await this.isHouseAdmin(houseId, adminId);
      if (!isAdmin) {
        throw { status: 403, message: 'Only house administrators can add balance' };
      }

      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 400, message: 'User is not a member of this house' };
      }

      // Validate amount
      if (!amount || parseFloat(amount) <= 0) {
        throw { status: 400, message: 'Amount must be positive' };
      }

      // Create adjustment record
      const { data, error } = await this.supabase
        .from('balance_adjustments')
        .insert([{
          house_id: houseId,
          user_id: userId,
          amount: parseFloat(amount),
          adjustment_type: 'add',
          description: description || 'Balance added',
          created_by: adminId
        }])
        .select()
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to add balance', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in addBalance:', error);
      throw error;
    }
  }

  /**
   * Reduce balance from a user
   * @param {string} houseId - House ID
   * @param {string} adminId - Admin user ID
   * @param {string} userId - Target user ID
   * @param {number} amount - Amount to reduce
   * @param {string} description - Description
   * @returns {Promise<Object>} - Created adjustment
   */
  async reduceBalance(houseId, adminId, userId, amount, description) {
    try {
      // Check if admin is an admin of this house
      const isAdmin = await this.isHouseAdmin(houseId, adminId);
      if (!isAdmin) {
        throw { status: 403, message: 'Only house administrators can reduce balance' };
      }

      // Check if user is a member of this house
      const isMember = await this.isHouseMember(houseId, userId);
      if (!isMember) {
        throw { status: 400, message: 'User is not a member of this house' };
      }

      // Validate amount
      if (!amount || parseFloat(amount) <= 0) {
        throw { status: 400, message: 'Amount must be positive' };
      }

      // Create adjustment record with negative amount
      const { data, error } = await this.supabase
        .from('balance_adjustments')
        .insert([{
          house_id: houseId,
          user_id: userId,
          amount: -parseFloat(amount), // Negative amount for reduction
          adjustment_type: 'reduce',
          description: description || 'Balance reduced',
          created_by: adminId
        }])
        .select()
        .single();

      if (error) {
        throw { status: 500, message: 'Failed to reduce balance', details: error };
      }

      return data;
    } catch (error) {
      console.error('Error in reduceBalance:', error);
      throw error;
    }
  }

  /**
   * Transfer balance between users
   * @param {string} houseId - House ID
   * @param {string} adminId - Admin user ID
   * @param {string} fromUserId - From user ID
   * @param {string} toUserId - To user ID
   * @param {number} amount - Amount to transfer
   * @param {string} description - Description
   * @returns {Promise<Object>} - Created adjustment pair
   */
  async transferBalance(houseId, adminId, fromUserId, toUserId, amount, description) {
    try {
      // Check if admin is an admin of this house
      const isAdmin = await this.isHouseAdmin(houseId, adminId);
      if (!isAdmin) {
        throw { status: 403, message: 'Only house administrators can transfer balance' };
      }

      // Check if both users are members of this house
      const isFromMember = await this.isHouseMember(houseId, fromUserId);
      if (!isFromMember) {
        throw { status: 400, message: 'From user is not a member of this house' };
      }

      const isToMember = await this.isHouseMember(houseId, toUserId);
      if (!isToMember) {
        throw { status: 400, message: 'To user is not a member of this house' };
      }

      // Validate amount
      if (!amount || parseFloat(amount) <= 0) {
        throw { status: 400, message: 'Amount must be positive' };
      }

      // Validate users are different
      if (fromUserId === toUserId) {
        throw { status: 400, message: 'Cannot transfer to the same user' };
      }

      // Start a transaction (using Supabase's limited transaction support)
      // First, create the outgoing adjustment (negative amount)
      const { data: fromAdjustment, error: fromError } = await this.supabase
        .from('balance_adjustments')
        .insert([{
          house_id: houseId,
          user_id: fromUserId,
          amount: -parseFloat(amount), // Negative amount for outgoing
          adjustment_type: 'transfer_out',
          description: description || 'Balance transferred out',
          created_by: adminId
        }])
        .select()
        .single();

      if (fromError) {
        throw { status: 500, message: 'Failed to create outgoing transfer', details: fromError };
      }

      // Then create the incoming adjustment (positive amount)
      const { data: toAdjustment, error: toError } = await this.supabase
        .from('balance_adjustments')
        .insert([{
          house_id: houseId,
          user_id: toUserId,
          amount: parseFloat(amount), // Positive amount for incoming
          adjustment_type: 'transfer_in',
          description: description || 'Balance transferred in',
          created_by: adminId,
          reference_adjustment_id: fromAdjustment.id // Link to the outgoing adjustment
        }])
        .select()
        .single();

      if (toError) {
        // If the second operation fails, try to roll back the first one
        await this.supabase
          .from('balance_adjustments')
          .delete()
          .eq('id', fromAdjustment.id);

        throw { status: 500, message: 'Failed to create incoming transfer', details: toError };
      }

      // Update the reference in the first adjustment to point to the second one
      await this.supabase
        .from('balance_adjustments')
        .update({ reference_adjustment_id: toAdjustment.id })
        .eq('id', fromAdjustment.id);

      return {
        from: fromAdjustment,
        to: toAdjustment
      };
    } catch (error) {
      console.error('Error in transferBalance:', error);
      throw error;
    }
  }

  /**
   * Get combined balances for a house
   * @param {string} houseId - House ID
   * @returns {Promise<Array>} - List of combined balances
   */
  async getCombinedBalances(houseId) {
    try {
      // Call the database function
      const { data, error } = await this.supabase
        .rpc('get_combined_balances', { house_id_param: houseId });

      if (error) {
        throw { status: 500, message: 'Failed to get combined balances', details: error };
      }

      // Get user details
      const userIds = data.map(item => item.user_id);
      const { data: users, error: usersError } = await this.supabase
        .from('users')
        .select('id, name, email')
        .in('id', userIds);

      if (usersError) {
        throw { status: 500, message: 'Failed to fetch user details', details: usersError };
      }

      // Combine data with user details
      const combinedBalances = data.map(item => {
        const user = users.find(u => u.id === item.user_id) || {};
        return {
          user_id: item.user_id,
          name: user.name || 'Unknown',
          email: user.email || '',
          original_balance: parseFloat(item.original_balance || 0),
          adjusted_balance: parseFloat(item.adjusted_balance || 0),
          final_balance: parseFloat(item.final_balance || 0)
        };
      });

      return combinedBalances;
    } catch (error) {
      console.error('Error in getCombinedBalances:', error);
      throw error;
    }
  }
}

module.exports = { BalanceAdjustmentService }; 