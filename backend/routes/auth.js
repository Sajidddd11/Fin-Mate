const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const supabase = require('../config/supabase');
const passport = require('../config/passport');
const transporter = require('../config/nodemailer');
const crypto = require('crypto');
const smsService = require('../services/smsService');

// Check if Google OAuth is configured
const isGoogleAuthEnabled = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - name
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *               name:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *                 description: Phone number with +88 prefix (Bangladesh)
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   format: uuid
 *                 name:
 *                   type: string
 *                 email:
 *                   type: string
 *                   format: email
 *                 phoneNumber:
 *                   type: string
 *                 token:
 *                   type: string
 *       400:
 *         description: Invalid input or user already exists
 *       500:
 *         description: Server error
 */
// Register a new user
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, phoneNumber } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ message: 'Email, password, and name are required' });
    }

    // Validate phone number format if provided
    if (phoneNumber) {
      // Check if it's a valid Bangladesh number (+8801XXXXXXXXX)
      if (phoneNumber.length !== 14 || !phoneNumber.startsWith('+8801')) {
        return res.status(400).json({ 
          message: 'Invalid phone number format. Must be a Bangladesh number with +88 prefix followed by 01 and 9 more digits (e.g., +8801788040850)' 
        });
      }
    }

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user in Supabase
    const { data: newUser, error } = await supabase
      .from('users')
      .insert([
        { email, password: hashedPassword, name, phone_number: phoneNumber || null }
      ])
      .select();

    if (error) {
      console.error('Error creating user:', error);
      return res.status(500).json({ message: 'Error creating user', error });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: newUser[0].id, email: newUser[0].email },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    // Send welcome SMS if phone number is provided
    if (phoneNumber) {
      try {
        const smsResult = await smsService.sendWelcomeSms(phoneNumber, name, newUser[0].id);
        console.log('Welcome SMS result:', smsResult);
      } catch (smsError) {
        console.error('Error sending welcome SMS:', smsError);
        // Continue with registration even if SMS fails
      }
    }

    res.status(201).json({
      id: newUser[0].id,
      name: newUser[0].name,
      email: newUser[0].email,
      phoneNumber: newUser[0].phone_number,
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login a user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 format: password
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                   format: uuid
 *                 name:
 *                   type: string
 *                 email:
 *                   type: string
 *                   format: email
 *                 token:
 *                   type: string
 *       400:
 *         description: Email and password are required
 *       401:
 *         description: Invalid credentials
 *       500:
 *         description: Server error
 */
// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log('Login request received for:', email);

    if (!email || !password) {
      console.log('Missing email or password');
      return res.status(400).json({ message: 'Email and password are required' });
    }

    // Check if user exists
    const { data: user, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user) {
      console.log('User not found or error:', error);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    console.log('User found:', { id: user.id, email: user.email });

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      console.log('Password does not match');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('Login successful, sending response');
    
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Google Authentication Routes - Only if Google OAuth is configured
if (isGoogleAuthEnabled) {
  /**
   * @swagger
   * /auth/google:
   *   get:
   *     summary: Initiate Google OAuth authentication
   *     tags: [Authentication]
   *     responses:
   *       302:
   *         description: Redirects to Google login
   */
  // Initiate Google OAuth login
  router.get('/google', passport.authenticate('google', {
    scope: ['profile', 'email']
  }));

  /**
   * @swagger
   * /auth/google/callback:
   *   get:
   *     summary: Handle Google OAuth callback
   *     tags: [Authentication]
   *     responses:
   *       302:
   *         description: Redirects to frontend with token
   *       401:
   *         description: Authentication failed
   */
  // Handle Google OAuth callback
  router.get('/google/callback', 
    passport.authenticate('google', { session: false, failureRedirect: '/auth?error=google_auth_failed' }),
    (req, res) => {
      try {
        // req.user contains the authenticated user and token from the strategy
        const { user, token } = req.user;
        
        // Redirect to frontend with token
        const redirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/callback?token=${token}&id=${user.id}&email=${encodeURIComponent(user.email)}&name=${encodeURIComponent(user.name)}`;
        
        res.redirect(redirectUrl);
      } catch (error) {
        console.error('Error in Google callback handler:', error);
        res.redirect('/auth?error=internal_server_error');
      }
    }
  );
} else {
  // Fallback route for when Google OAuth is not configured
  router.get('/google', (req, res) => {
    res.status(501).json({ 
      message: 'Google authentication is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your .env file.' 
    });
  });
}

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Request password reset
 *     tags: [Authentication]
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
 *     responses:
 *       200:
 *         description: Password reset email sent
 *       400:
 *         description: Invalid email
 *       404:
 *         description: User not found
 *       500:
 *         description: Server error
 */
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check if user exists
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('email', email)
      .single();

    if (userError || !user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour from now

    // Store reset token in database
    const { error: tokenError } = await supabase
      .from('password_reset_tokens')
      .insert([
        {
          user_id: user.id,
          token: resetToken,
          expires_at: resetTokenExpiry
        }
      ]);

    if (tokenError) {
      console.error('Error storing reset token:', tokenError);
      return res.status(500).json({ message: 'Error generating reset token', error: tokenError });
    }

    // Create reset URL
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    // Send email
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Fin-Mate Password Reset',
      html: `
        <h1>Hello ${user.name},</h1>
        <p>You requested a password reset for your Fin-Mate account.</p>
        <p>Please click the link below to reset your password:</p>
        <a href="${resetUrl}" style="padding: 10px 15px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">Reset Password</a>
        <p>This link will expire in 1 hour.</p>
        <p>If you didn't request this, please ignore this email.</p>
        <p>Thank you,<br>Fin-Mate Team</p>
      `
    };

    await transporter.sendMail(mailOptions);

    res.json({ message: 'Password reset email sent' });
  } catch (error) {
    console.error('Password reset request error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Reset password with token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *               - password
 *             properties:
 *               token:
 *                 type: string
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *     responses:
 *       200:
 *         description: Password reset successful
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Invalid or expired token
 *       500:
 *         description: Server error
 */
router.post('/reset-password', async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: 'Token and password are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Find token in database
    const { data: resetData, error: resetError } = await supabase
      .from('password_reset_tokens')
      .select('user_id, expires_at')
      .eq('token', token)
      .single();

    if (resetError || !resetData) {
      return res.status(401).json({ message: 'Invalid reset token' });
    }

    // Check if token is expired
    if (new Date(resetData.expires_at) < new Date()) {
      return res.status(401).json({ message: 'Reset token has expired' });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Update user password
    const { error: updateError } = await supabase
      .from('users')
      .update({ password: hashedPassword, updated_at: new Date().toISOString() })
      .eq('id', resetData.user_id);

    if (updateError) {
      return res.status(500).json({ message: 'Error updating password', error: updateError });
    }

    // Delete used token
    await supabase
      .from('password_reset_tokens')
      .delete()
      .eq('token', token);

    res.json({ message: 'Password reset successful' });
  } catch (error) {
    console.error('Password reset error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router; 