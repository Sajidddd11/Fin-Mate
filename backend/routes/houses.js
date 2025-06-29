const express = require('express');
const router = express.Router();
const supabase = require('../config/supabase');
const auth = require('../middleware/auth');
const { HouseService } = require('../services/houseService');

// Initialize the house service
const houseService = new HouseService(supabase);

/**
 * @swagger
 * components:
 *   schemas:
 *     House:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The house ID
 *         name:
 *           type: string
 *           description: House name
 *         address:
 *           type: string
 *           description: House address
 *         owner_id:
 *           type: string
 *           format: uuid
 *           description: ID of the house owner
 *         created_at:
 *           type: string
 *           format: date-time
 *           description: Creation timestamp
 *         updated_at:
 *           type: string
 *           format: date-time
 *           description: Last update timestamp
 *         members:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/HouseMember'
 *         settings:
 *           type: object
 *           description: House settings
 *     HouseMember:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: The member ID
 *         house_id:
 *           type: string
 *           format: uuid
 *           description: The house ID
 *         user_id:
 *           type: string
 *           format: uuid
 *           description: The user ID
 *         role:
 *           type: string
 *           enum: [owner, admin, member]
 *           description: Member role
 *         joined_at:
 *           type: string
 *           format: date-time
 *           description: Join timestamp
 *         status:
 *           type: string
 *           enum: [active, pending, inactive]
 *           description: Member status
 */

/**
 * @swagger
 * /houses:
 *   get:
 *     summary: Get all houses for the current user
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of houses
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/House'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}:
 *   get:
 *     summary: Get a specific house
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *     responses:
 *       200:
 *         description: House details
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/House'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses:
 *   post:
 *     summary: Create a new house
 *     tags: [Houses]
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
 *             properties:
 *               name:
 *                 type: string
 *                 description: House name
 *               address:
 *                 type: string
 *                 description: House address
 *               settings:
 *                 type: object
 *                 description: House settings
 *     responses:
 *       201:
 *         description: House created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/House'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}:
 *   put:
 *     summary: Update a house
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: House name
 *               address:
 *                 type: string
 *                 description: House address
 *     responses:
 *       200:
 *         description: House updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/House'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}:
 *   delete:
 *     summary: Delete a house
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *     responses:
 *       200:
 *         description: House deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}/invite:
 *   post:
 *     summary: Invite a user to a house
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email of the user to invite
 *     responses:
 *       200:
 *         description: Invitation sent successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}/member/{memberId}:
 *   put:
 *     summary: Update a house member
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Member ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [admin, member]
 *                 description: Member role
 *               status:
 *                 type: string
 *                 enum: [active, inactive]
 *                 description: Member status
 *     responses:
 *       200:
 *         description: Member updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/HouseMember'
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House or member not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}/member/{memberId}:
 *   delete:
 *     summary: Remove a member from a house
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Member ID
 *     responses:
 *       200:
 *         description: Member removed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House or member not found
 *       500:
 *         description: Server error
 */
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

/**
 * @swagger
 * /houses/{houseId}/settings:
 *   put:
 *     summary: Update house settings
 *     tags: [Houses]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: houseId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: House ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             description: House settings object
 *     responses:
 *       200:
 *         description: Settings updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: House not found
 *       500:
 *         description: Server error
 */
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