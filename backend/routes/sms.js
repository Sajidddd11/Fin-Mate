const express = require('express');
const router = express.Router();
const smsService = require('../services/smsService');
const auth = require('../middleware/auth');
const supabase = require('../config/supabase');

/**
 * @swagger
 * /sms/send-otp:
 *   post:
 *     summary: Send OTP verification code to a phone number
 *     tags: [SMS]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 description: Phone number to verify with +88 prefix
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       400:
 *         description: Invalid input or failed to send OTP
 *       500:
 *         description: Server error
 */
router.post('/send-otp', async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    const result = await smsService.sendOTPSms(phoneNumber);

    if (!result.success) {
      return res.status(400).json({ message: result.message, error: result.error });
    }

    res.json({ message: 'OTP sent successfully', phoneNumber: result.phoneNumber });
  } catch (error) {
    console.error('Error sending OTP:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /sms/verify-otp:
 *   post:
 *     summary: Verify OTP code for a phone number
 *     tags: [SMS]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - otpCode
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 description: Phone number to verify with +88 prefix
 *               otpCode:
 *                 type: string
 *                 description: OTP code received via SMS
 *     responses:
 *       200:
 *         description: Phone number verified successfully
 *       400:
 *         description: Invalid input or verification failed
 *       500:
 *         description: Server error
 */
router.post('/verify-otp', async (req, res) => {
  try {
    const { phoneNumber, otpCode } = req.body;

    if (!phoneNumber || !otpCode) {
      return res.status(400).json({ message: 'Phone number and OTP code are required' });
    }

    const result = await smsService.verifyOTP(phoneNumber, otpCode);

    if (!result.success) {
      return res.status(400).json({ 
        message: result.message, 
        remainingAttempts: result.remainingAttempts 
      });
    }

    res.json({ message: 'Phone number verified successfully' });
  } catch (error) {
    console.error('Error verifying OTP:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /sms/send:
 *   post:
 *     summary: Send an SMS message
 *     tags: [SMS]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - message
 *               - type
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 description: Recipient phone number with +88 prefix
 *               message:
 *                 type: string
 *                 description: SMS message content
 *               type:
 *                 type: string
 *                 description: Type of notification (welcome, password_reset, etc.)
 *     responses:
 *       200:
 *         description: SMS sent successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post('/send', auth, async (req, res) => {
  try {
    const { phoneNumber, message, type } = req.body;
    const userId = req.user.id;

    if (!phoneNumber || !message || !type) {
      return res.status(400).json({ message: 'Phone number, message, and type are required' });
    }

    const result = await smsService.sendSms(phoneNumber, message, type, userId);

    if (!result.success) {
      return res.status(400).json({ message: result.message, error: result.error });
    }

    res.json({ message: 'SMS sent successfully', data: result.data });
  } catch (error) {
    console.error('Error sending SMS:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /sms/history:
 *   get:
 *     summary: Get SMS notification history for the current user
 *     tags: [SMS]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Maximum number of records to return
 *     responses:
 *       200:
 *         description: SMS history retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/history', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;

    const history = await smsService.getSmsHistory(userId, limit);
    res.json(history);
  } catch (error) {
    console.error('Error getting SMS history:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /sms/test:
 *   post:
 *     summary: Send a test SMS message
 *     tags: [SMS]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 description: Recipient phone number with +88 prefix
 *     responses:
 *       200:
 *         description: Test SMS sent successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post('/test', auth, async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    const userId = req.user.id;

    if (!phoneNumber) {
      return res.status(400).json({ message: 'Phone number is required' });
    }

    // Get user name for personalized message
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('name')
      .eq('id', userId)
      .single();

    if (userError) {
      console.error('Error fetching user:', userError);
      return res.status(500).json({ message: 'Error fetching user data', error: userError });
    }

    const message = `Hello ${user.name}, this is a test message from Fin-Mate. Your notifications are working correctly!`;
    const result = await smsService.sendSms(phoneNumber, message, 'test', userId);

    if (!result.success) {
      return res.status(400).json({ message: result.message, error: result.error });
    }

    res.json({ message: 'Test SMS sent successfully', data: result.data });
  } catch (error) {
    console.error('Error sending test SMS:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 