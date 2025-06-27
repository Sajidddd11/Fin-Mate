const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { HouseService } = require('../services/houseService');

// Initialize the house service
const houseService = new HouseService(supabase);

// Get all houses for the current user
router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const houses = await houseService.getHousesForUser(userId);
    res.json(houses);
  } catch (error) {
    console.error('Error in get houses:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Get a specific house
router.get('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const house = await houseService.getHouse(houseId, userId);
    res.json(house);
  } catch (error) {
    console.error('Error in get house:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Create a new house
router.post('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const houseData = req.body;
    const house = await houseService.createHouse(userId, houseData);
    res.status(201).json(house);
  } catch (error) {
    console.error('Error in create house:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Update a house
router.put('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const houseData = req.body;
    const updatedHouse = await houseService.updateHouse(houseId, userId, houseData);
    res.json(updatedHouse);
  } catch (error) {
    console.error('Error in update house:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Delete a house
router.delete('/:houseId', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const result = await houseService.deleteHouse(houseId, userId);
    res.json(result);
  } catch (error) {
    console.error('Error in delete house:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Invite a user to a house
router.post('/:houseId/invite', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const { email } = req.body;
    const userId = req.user.id;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }
    
    console.log(`Inviting user with email ${email} to house ${houseId} by user ${userId}`);
    const result = await houseService.inviteUser(houseId, userId, email);
    console.log('Invitation successful:', result);
    res.json(result);
  } catch (error) {
    console.error('Error in invite user:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Update a house member
router.put('/:houseId/member/:memberId', auth, async (req, res) => {
  try {
    const { houseId, memberId } = req.params;
    const userId = req.user.id;
    const memberData = req.body;
    const updatedMember = await houseService.updateMember(houseId, userId, memberId, memberData);
    res.json(updatedMember);
  } catch (error) {
    console.error('Error in update member:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Remove a member from a house
router.delete('/:houseId/member/:memberId', auth, async (req, res) => {
  try {
    const { houseId, memberId } = req.params;
    const userId = req.user.id;
    const result = await houseService.removeMember(houseId, userId, memberId);
    res.json(result);
  } catch (error) {
    console.error('Error in remove member:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

// Update house settings
router.put('/:houseId/settings', auth, async (req, res) => {
  try {
    const { houseId } = req.params;
    const userId = req.user.id;
    const settingsData = req.body;
    const updatedSettings = await houseService.updateSettings(houseId, userId, settingsData);
    res.json(updatedSettings);
  } catch (error) {
    console.error('Error in update settings:', error);
    res.status(error.status || 500).json({ 
      message: error.message || 'Server error', 
      error: error.details || error.message 
    });
  }
});

module.exports = router; 