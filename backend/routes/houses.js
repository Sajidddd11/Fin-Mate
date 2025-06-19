const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');

// Get all houses for the logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all houses where the user is a member
    const { data: memberHouses, error: memberError } = await supabase
      .from('house_members')
      .select('house_id')
      .eq('user_id', userId);

    if (memberError) {
      console.error('Error fetching member houses:', memberError);
      return res.status(500).json({ message: 'Failed to fetch houses', error: memberError });
    }

    if (!memberHouses || memberHouses.length === 0) {
      return res.json([]);
    }

    // Extract house IDs
    const houseIds = memberHouses.map(h => h.house_id);

    // Get house details
    const { data: houses, error: housesError } = await supabase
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
      console.error('Error fetching houses:', housesError);
      return res.status(500).json({ message: 'Failed to fetch houses', error: housesError });
    }

    res.json(houses);
  } catch (error) {
    console.error('Error in get houses:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get a single house by ID
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if user is a member of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', id)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      return res.status(404).json({ message: 'House not found or you are not a member' });
    }

    // Get house details with members and settings
    const { data: house, error: houseError } = await supabase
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
      .eq('id', id)
      .single();

    if (houseError || !house) {
      console.error('Error fetching house:', houseError);
      return res.status(404).json({ message: 'House not found' });
    }

    res.json(house);
  } catch (error) {
    console.error('Error in get house:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create a new house
router.post('/', auth, async (req, res) => {
  try {
    const { name, address } = req.body;
    const userId = req.user.id;

    if (!name) {
      return res.status(400).json({ message: 'House name is required' });
    }

    // Create house
    const { data: house, error: houseError } = await supabase
      .from('houses')
      .insert([{ name, address, created_by: userId }])
      .select()
      .single();

    if (houseError) {
      console.error('Error creating house:', houseError);
      return res.status(500).json({ message: 'Failed to create house', error: houseError });
    }

    // Add creator as admin member
    const { error: memberError } = await supabase
      .from('house_members')
      .insert([{
        house_id: house.id,
        user_id: userId,
        is_admin: true
      }]);

    if (memberError) {
      console.error('Error adding house member:', memberError);
      // Try to delete the house if member creation fails
      await supabase.from('houses').delete().eq('id', house.id);
      return res.status(500).json({ message: 'Failed to add member', error: memberError });
    }

    // Create default house settings
    const { error: settingsError } = await supabase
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

    res.status(201).json(house);
  } catch (error) {
    console.error('Error in create house:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a house
router.put('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address } = req.body;
    const userId = req.user.id;

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', id)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You must be a house admin to update house details' });
    }

    // Update house
    const { data: house, error: houseError } = await supabase
      .from('houses')
      .update({ name, address, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (houseError) {
      console.error('Error updating house:', houseError);
      return res.status(500).json({ message: 'Failed to update house', error: houseError });
    }

    res.json(house);
  } catch (error) {
    console.error('Error in update house:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a house
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', id)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You must be a house admin to delete the house' });
    }

    // Delete house (cascades to members, settings, expenses, etc.)
    const { error: deleteError } = await supabase
      .from('houses')
      .delete()
      .eq('id', id);

    if (deleteError) {
      console.error('Error deleting house:', deleteError);
      return res.status(500).json({ message: 'Failed to delete house', error: deleteError });
    }

    res.json({ message: 'House deleted successfully' });
  } catch (error) {
    console.error('Error in delete house:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Invite a user to a house
router.post('/:id/invite', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { email } = req.body;
    const userId = req.user.id;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', id)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You must be a house admin to invite users' });
    }

    // Find user by email
    const { data: invitedUser, error: userError } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('email', email)
      .single();

    if (userError || !invitedUser) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    // Check if user is already a member
    const { data: existingMember, error: existingError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', id)
      .eq('user_id', invitedUser.id)
      .single();

    if (existingMember) {
      return res.status(400).json({ message: 'User is already a member of this house' });
    }

    // Add user as member
    const { data: newMember, error: addError } = await supabase
      .from('house_members')
      .insert([{
        house_id: id,
        user_id: invitedUser.id,
        is_admin: false
      }])
      .select()
      .single();

    if (addError) {
      console.error('Error adding house member:', addError);
      return res.status(500).json({ message: 'Failed to add member', error: addError });
    }

    res.status(201).json({
      message: 'User invited successfully',
      member: {
        ...newMember,
        user: {
          id: invitedUser.id,
          name: invitedUser.name,
          email: invitedUser.email
        }
      }
    });
  } catch (error) {
    console.error('Error in invite user:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update house member (make admin or remove admin)
router.put('/:houseId/members/:memberId', auth, async (req, res) => {
  try {
    const { houseId, memberId } = req.params;
    const { is_admin } = req.body;
    const userId = req.user.id;

    // Check if user is admin of this house
    const { data: adminMembership, error: adminError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (adminError || !adminMembership) {
      return res.status(403).json({ message: 'You must be a house admin to update members' });
    }

    // Update member
    const { data: updatedMember, error: updateError } = await supabase
      .from('house_members')
      .update({ is_admin })
      .eq('id', memberId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating house member:', updateError);
      return res.status(500).json({ message: 'Failed to update member', error: updateError });
    }

    res.json(updatedMember);
  } catch (error) {
    console.error('Error in update member:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Remove a member from a house
router.delete('/:houseId/members/:memberId', auth, async (req, res) => {
  try {
    const { houseId, memberId } = req.params;
    const userId = req.user.id;

    // Check if user is admin or removing themselves
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', houseId)
      .eq('user_id', userId)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You are not a member of this house' });
    }

    // Get the member to be removed
    const { data: memberToRemove, error: memberToRemoveError } = await supabase
      .from('house_members')
      .select('*')
      .eq('id', memberId)
      .single();

    if (memberToRemoveError || !memberToRemove) {
      return res.status(404).json({ message: 'Member not found' });
    }

    if (!membership.is_admin && userId !== memberToRemove.user_id) {
      return res.status(403).json({ message: 'You must be a house admin to remove other members' });
    }

    // Delete member
    const { error: deleteError } = await supabase
      .from('house_members')
      .delete()
      .eq('id', memberId);

    if (deleteError) {
      console.error('Error removing house member:', deleteError);
      return res.status(500).json({ message: 'Failed to remove member', error: deleteError });
    }

    res.json({ message: 'Member removed successfully' });
  } catch (error) {
    console.error('Error in remove member:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update house settings
router.put('/:id/settings', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { 
      breakfast_factor, 
      lunch_factor, 
      dinner_factor,
      breakfast_cutoff_time,
      lunch_cutoff_time,
      dinner_cutoff_time
    } = req.body;
    const userId = req.user.id;

    // Check if user is admin of this house
    const { data: membership, error: membershipError } = await supabase
      .from('house_members')
      .select('*')
      .eq('house_id', id)
      .eq('user_id', userId)
      .eq('is_admin', true)
      .single();

    if (membershipError || !membership) {
      return res.status(403).json({ message: 'You must be a house admin to update settings' });
    }

    // Check if settings exist
    const { data: existingSettings } = await supabase
      .from('house_settings')
      .select('*')
      .eq('house_id', id)
      .single();

    let settings;
    
    if (!existingSettings) {
      // Create settings if they don't exist
      const { data: newSettings, error: createError } = await supabase
        .from('house_settings')
        .insert([{
          house_id: id,
          breakfast_factor: breakfast_factor || 1.0,
          lunch_factor: lunch_factor || 1.0,
          dinner_factor: dinner_factor || 1.0,
          breakfast_cutoff_time: breakfast_cutoff_time || '09:00:00',
          lunch_cutoff_time: lunch_cutoff_time || '12:00:00',
          dinner_cutoff_time: dinner_cutoff_time || '18:00:00'
        }])
        .select()
        .single();

      if (createError) {
        console.error('Error creating house settings:', createError);
        return res.status(500).json({ message: 'Failed to create settings', error: createError });
      }

      settings = newSettings;
    } else {
      // Update existing settings
      const { data: updatedSettings, error: updateError } = await supabase
        .from('house_settings')
        .update({
          breakfast_factor: breakfast_factor || existingSettings.breakfast_factor,
          lunch_factor: lunch_factor || existingSettings.lunch_factor,
          dinner_factor: dinner_factor || existingSettings.dinner_factor,
          breakfast_cutoff_time: breakfast_cutoff_time || existingSettings.breakfast_cutoff_time,
          lunch_cutoff_time: lunch_cutoff_time || existingSettings.lunch_cutoff_time,
          dinner_cutoff_time: dinner_cutoff_time || existingSettings.dinner_cutoff_time,
          updated_at: new Date().toISOString()
        })
        .eq('house_id', id)
        .select()
        .single();

      if (updateError) {
        console.error('Error updating house settings:', updateError);
        return res.status(500).json({ message: 'Failed to update settings', error: updateError });
      }

      settings = updatedSettings;
    }

    res.json(settings);
  } catch (error) {
    console.error('Error in update settings:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 