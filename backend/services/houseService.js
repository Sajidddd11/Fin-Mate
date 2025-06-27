/**
 * House Service
 * Handles all business logic related to houses
 */
class HouseService {
  constructor(supabase) {
    this.supabase = supabase;
  }

  /**
   * Get all houses for a user
   * @param {string} userId - User ID
   * @returns {Promise<Array>} - List of houses
   */
  async getHousesForUser(userId) {
    try {
      // Get all houses where the user is a member
      const { data: memberHouses, error: memberError } = await this.supabase
        .from('house_members')
        .select('house_id')
        .eq('user_id', userId);

      if (memberError) {
        throw { status: 500, message: 'Failed to fetch houses', details: memberError };
      }

      if (!memberHouses || memberHouses.length === 0) {
        return [];
      }

      // Extract house IDs
      const houseIds = memberHouses.map(h => h.house_id);

      // Get house details
      const { data: houses, error: housesError } = await this.supabase
        .from('houses')
        .select(`
          *,
          members:house_members(
            id,
            user_id,
            is_admin,
            balance,
            joined_at,
            users:user_id(id, name, email)
          ),
          settings:house_settings(*)
        `)
        .in('id', houseIds)
        .order('created_at', { ascending: false });

      if (housesError) {
        throw { status: 500, message: 'Failed to fetch houses', details: housesError };
      }

      return houses;
    } catch (error) {
      console.error('Error in getHousesForUser:', error);
      throw error;
    }
  }

  /**
   * Get a house by ID
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - House details
   */
  async getHouse(houseId, userId) {
    try {
      // Check if user is a member of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .single();

      if (membershipError || !membership) {
        throw { status: 404, message: 'House not found or you are not a member' };
      }

      // Get house details with members and settings
      const { data: house, error: houseError } = await this.supabase
        .from('houses')
        .select(`
          *,
          members:house_members(
            id,
            user_id,
            is_admin,
            balance,
            joined_at,
            users:user_id(id, name, email)
          ),
          settings:house_settings(*)
        `)
        .eq('id', houseId)
        .single();

      if (houseError || !house) {
        throw { status: 404, message: 'House not found' };
      }

      return house;
    } catch (error) {
      console.error('Error in getHouse:', error);
      throw error;
    }
  }

  /**
   * Create a new house
   * @param {string} userId - User ID
   * @param {Object} houseData - House data
   * @returns {Promise<Object>} - Created house
   */
  async createHouse(userId, houseData) {
    try {
      const { name, address } = houseData;

      if (!name) {
        throw { status: 400, message: 'House name is required' };
      }

      // Create house
      const { data: house, error: houseError } = await this.supabase
        .from('houses')
        .insert([{ name, address, created_by: userId }])
        .select()
        .single();

      if (houseError) {
        throw { status: 500, message: 'Failed to create house', details: houseError };
      }

      // Add creator as admin member
      const { error: memberError } = await this.supabase
        .from('house_members')
        .insert([{
          house_id: house.id,
          user_id: userId,
          is_admin: true
        }]);

      if (memberError) {
        // Try to delete the house if member creation fails
        await this.supabase.from('houses').delete().eq('id', house.id);
        throw { status: 500, message: 'Failed to add member', details: memberError };
      }

      // Create default house settings
      const { error: settingsError } = await this.supabase
        .from('house_settings')
        .insert([{
          house_id: house.id,
          breakfast_factor: 1.0,
          lunch_factor: 1.0,
          dinner_factor: 1.0
        }]);

      if (settingsError) {
        console.error('Error creating house settings:', settingsError);
        // Continue anyway, settings can be created later
      }

      return house;
    } catch (error) {
      console.error('Error in createHouse:', error);
      throw error;
    }
  }

  /**
   * Update a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {Object} houseData - House data
   * @returns {Promise<Object>} - Updated house
   */
  async updateHouse(houseId, userId, houseData) {
    try {
      const { name, address } = houseData;

      // Check if user is admin of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      if (membershipError || !membership) {
        throw { status: 403, message: 'You must be a house admin to update house details' };
      }

      // Update house
      const { data: house, error: houseError } = await this.supabase
        .from('houses')
        .update({ name, address, updated_at: new Date().toISOString() })
        .eq('id', houseId)
        .select()
        .single();

      if (houseError) {
        throw { status: 500, message: 'Failed to update house', details: houseError };
      }

      return house;
    } catch (error) {
      console.error('Error in updateHouse:', error);
      throw error;
    }
  }

  /**
   * Delete a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @returns {Promise<Object>} - Result
   */
  async deleteHouse(houseId, userId) {
    try {
      // Check if user is admin of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      if (membershipError || !membership) {
        throw { status: 403, message: 'You must be a house admin to delete the house' };
      }

      // Delete house (cascades to members, settings, expenses, etc.)
      const { error: deleteError } = await this.supabase
        .from('houses')
        .delete()
        .eq('id', houseId);

      if (deleteError) {
        throw { status: 500, message: 'Failed to delete house', details: deleteError };
      }

      return { message: 'House deleted successfully' };
    } catch (error) {
      console.error('Error in deleteHouse:', error);
      throw error;
    }
  }

  /**
   * Invite a user to a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {string} email - Email of user to invite
   * @returns {Promise<Object>} - Result
   */
  async inviteUser(houseId, userId, email) {
    try {
      // Check if user is admin of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .single();

      if (membershipError) {
        console.error('Membership error:', membershipError);
        throw { status: 403, message: 'You must be a member of this house to invite others' };
      }

      const isAdmin = membership && membership.is_admin;
      if (!isAdmin) {
        throw { status: 403, message: 'You must be a house admin to invite members' };
      }

      // Find user by email
      const { data: invitedUser, error: userError } = await this.supabase
        .from('users')
        .select('id, name, email')
        .eq('email', email)
        .single();

      if (userError) {
        console.error('User error:', userError);
        throw { status: 404, message: 'User not found with that email' };
      }

      // Check if user is already a member
      const { data: existingMember, error: existingError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', invitedUser.id)
        .single();

      if (existingMember) {
        throw { status: 400, message: 'User is already a member of this house' };
      }

      // Add user to house
      const { data: newMember, error: addError } = await this.supabase
        .from('house_members')
        .insert([{
          house_id: houseId,
          user_id: invitedUser.id,
          is_admin: false
        }])
        .select()
        .single();

      if (addError) {
        console.error('Add error:', addError);
        throw { status: 500, message: 'Failed to add member', details: addError };
      }

      return { 
        message: 'User added to house successfully', 
        member: {
          ...newMember,
          user: invitedUser
        }
      };
    } catch (error) {
      console.error('Error in inviteUser:', error);
      throw error;
    }
  }

  /**
   * Update a house member
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {string} memberId - Member ID
   * @param {Object} memberData - Member data
   * @returns {Promise<Object>} - Updated member
   */
  async updateMember(houseId, userId, memberId, memberData) {
    try {
      const { is_admin } = memberData;

      // Check if user is admin of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      if (membershipError || !membership) {
        throw { status: 403, message: 'You must be a house admin to update member roles' };
      }

      // Get the member to update
      const { data: memberToUpdate, error: memberError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('id', memberId)
        .eq('house_id', houseId)
        .single();

      if (memberError || !memberToUpdate) {
        throw { status: 404, message: 'Member not found' };
      }

      // Update member
      const { data: updatedMember, error: updateError } = await this.supabase
        .from('house_members')
        .update({ is_admin })
        .eq('id', memberId)
        .select()
        .single();

      if (updateError) {
        throw { status: 500, message: 'Failed to update member', details: updateError };
      }

      return updatedMember;
    } catch (error) {
      console.error('Error in updateMember:', error);
      throw error;
    }
  }

  /**
   * Remove a member from a house
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {string} memberId - Member ID
   * @returns {Promise<Object>} - Result
   */
  async removeMember(houseId, userId, memberId) {
    try {
      // Check if user is admin of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      if (membershipError || !membership) {
        throw { status: 403, message: 'You must be a house admin to remove members' };
      }

      // Get the member to remove
      const { data: memberToRemove, error: memberError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('id', memberId)
        .eq('house_id', houseId)
        .single();

      if (memberError || !memberToRemove) {
        throw { status: 404, message: 'Member not found' };
      }

      // Remove member
      const { error: removeError } = await this.supabase
        .from('house_members')
        .delete()
        .eq('id', memberId);

      if (removeError) {
        throw { status: 500, message: 'Failed to remove member', details: removeError };
      }

      return { message: 'Member removed successfully' };
    } catch (error) {
      console.error('Error in removeMember:', error);
      throw error;
    }
  }

  /**
   * Update house settings
   * @param {string} houseId - House ID
   * @param {string} userId - User ID
   * @param {Object} settingsData - Settings data
   * @returns {Promise<Object>} - Updated settings
   */
  async updateSettings(houseId, userId, settingsData) {
    try {
      // Check if user is admin of this house
      const { data: membership, error: membershipError } = await this.supabase
        .from('house_members')
        .select('*')
        .eq('house_id', houseId)
        .eq('user_id', userId)
        .eq('is_admin', true)
        .single();

      if (membershipError || !membership) {
        throw { status: 403, message: 'You must be a house admin to update settings' };
      }

      // Get current settings
      const { data: currentSettings, error: settingsError } = await this.supabase
        .from('house_settings')
        .select('*')
        .eq('house_id', houseId)
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') { // PGRST116 is "no rows returned"
        throw { status: 500, message: 'Failed to fetch settings', details: settingsError };
      }

      let result;

      if (currentSettings) {
        // Update existing settings
        const { data: updatedSettings, error: updateError } = await this.supabase
          .from('house_settings')
          .update({
            ...settingsData,
            updated_at: new Date().toISOString()
          })
          .eq('id', currentSettings.id)
          .select()
          .single();

        if (updateError) {
          throw { status: 500, message: 'Failed to update settings', details: updateError };
        }

        result = updatedSettings;
      } else {
        // Create new settings
        const { data: newSettings, error: createError } = await this.supabase
          .from('house_settings')
          .insert([{
            house_id: houseId,
            ...settingsData
          }])
          .select()
          .single();

        if (createError) {
          throw { status: 500, message: 'Failed to create settings', details: createError };
        }

        result = newSettings;
      }

      return result;
    } catch (error) {
      console.error('Error in updateSettings:', error);
      throw error;
    }
  }
}

module.exports = { HouseService }; 