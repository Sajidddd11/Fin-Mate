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
 *               - phoneNumber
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
 *       200:
 *         description: Registration initiated, OTP sent to phone number
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 phoneNumber:
 *                   type: string
 *                 registrationData:
 *                   type: string
 *       400:
 *         description: Invalid input or user already exists
 *       500:
 *         description: Server error
 */
// Register a new user - Step 1: Validate data and send OTP
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, phoneNumber } = req.body;

    if (!email || !password || !name || !phoneNumber) {
      return res.status(400).json({ message: 'Email, password, name, and phone number are required' });
    }

    // Validate phone number format
    if (phoneNumber.length !== 14 || !phoneNumber.startsWith('+8801')) {
      return res.status(400).json({ 
        message: 'Invalid phone number format. Must be a Bangladesh number with +88 prefix followed by 01 and 9 more digits (e.g., +8801788040850)' 
      });
    }

    // Check if user already exists
    const { data: existingUser } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Check if phone number is already registered
    const { data: existingPhone } = await supabase
      .from('users')
      .select('*')
      .eq('phone_number', phoneNumber)
      .single();

    if (existingPhone) {
      return res.status(400).json({ message: 'Phone number is already registered' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user directly (sign-up OTP disabled)
    const { data: newUser, error: createError } = await supabase
      .from('users')
      .insert([
        { email, password: hashedPassword, name, phone_number: phoneNumber }
      ])
      .select();

    if (createError || !newUser || !newUser[0]) {
      console.error('Error creating user:', createError);
      return res.status(500).json({
        success: false,
        message: 'Error creating user',
        error: createError
      });
    }

    const token = jwt.sign(
      { id: newUser[0].id, email: newUser[0].email },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      id: newUser[0].id,
      name: newUser[0].name,
      email: newUser[0].email,
      phoneNumber: newUser[0].phone_number,
      avatar_url: newUser[0].avatar_url,
      token
    });
  } catch (error) {
    console.error('Registration initiation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /auth/verify-and-register:
 *   post:
 *     summary: Verify OTP and complete user registration
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - otpCode
 *               - registrationData
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 description: Phone number with +88 prefix
 *               otpCode:
 *                 type: string
 *                 description: OTP code received via SMS
 *               registrationData:
 *                 type: string
 *                 description: Registration data token from previous step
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
 *         description: Invalid input or verification failed
 *       500:
 *         description: Server error
 */
// Register a new user - Step 2: Verify OTP and create user
router.post('/verify-and-register', async (req, res) => {
  try {
    console.log('Verify and register request received:', {
      phoneNumber: req.body.phoneNumber,
      otpProvided: !!req.body.otpCode,
      registrationDataProvided: !!req.body.registrationData
    });
    
    const { phoneNumber, otpCode, registrationData } = req.body;

    if (!phoneNumber || !otpCode || !registrationData) {
      console.log('Missing required fields:', { 
        phoneNumber: !!phoneNumber, 
        otpCode: !!otpCode, 
        registrationData: !!registrationData 
      });
      return res.status(400).json({ 
        success: false,
        message: 'Phone number, OTP code, and registration data are required' 
      });
    }

    // Verify OTP
    console.log('Verifying OTP for phone number:', phoneNumber);
    const verificationResult = await smsService.verifyOTP(phoneNumber, otpCode);
    console.log('OTP verification result:', verificationResult);

    if (!verificationResult.success) {
      console.log('OTP verification failed:', verificationResult.message);
      return res.status(400).json({ 
        success: false,
        message: verificationResult.message, 
        remainingAttempts: verificationResult.remainingAttempts 
      });
    }

    // Decode registration data
    let decodedData;
    try {
      decodedData = jwt.verify(registrationData, process.env.JWT_SECRET);
      console.log('Registration data decoded successfully');
    } catch (jwtError) {
      console.error('JWT verification error:', jwtError);
      return res.status(400).json({ 
        success: false,
        message: 'Invalid or expired registration data' 
      });
    }

    const { email, password, name } = decodedData;
    console.log('Creating user with email:', email);

    // Create user in Supabase
    const { data: newUser, error } = await supabase
      .from('users')
      .insert([
        { email, password, name, phone_number: phoneNumber }
      ])
      .select();

    if (error) {
      console.error('Error creating user:', error);
      return res.status(500).json({ 
        success: false,
        message: 'Error creating user', 
        error 
      });
    }

    console.log('User created successfully:', newUser[0].id);

    // Generate JWT token
    const token = jwt.sign(
      { id: newUser[0].id, email: newUser[0].email },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('Sending successful response with token');
    res.status(201).json({
      success: true,
      id: newUser[0].id,
      name: newUser[0].name,
      email: newUser[0].email,
      phoneNumber: newUser[0].phone_number,
      avatar_url: newUser[0].avatar_url, // Include avatar URL
      token
    });
  } catch (error) {
    console.error('Registration completion error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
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
      avatar_url: user.avatar_url, // Include avatar URL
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
  router.get('/google', (req, res, next) => {
    // Store the source parameter (app or browser) to use after authentication
    const source = req.query.source || 'browser';
    
    // Use state parameter to pass the source through Google OAuth flow
    const state = Buffer.from(JSON.stringify({ source })).toString('base64');
    
    passport.authenticate('google', {
      scope: ['profile', 'email'],
      state: state
    })(req, res, next);
  });

  /**
   * @swagger
   * /auth/google/callback:
   *   get:
   *     summary: Handle Google OAuth callback
   *     tags: [Authentication]
   *     responses:
   *       302:
   *         description: Redirects to frontend with token or phone verification
   *       401:
   *         description: Authentication failed
   */
  // Handle Google OAuth callback
  router.get('/google/callback', 
    passport.authenticate('google', { session: false, failureRedirect: '/auth?error=google_auth_failed' }),
    (req, res) => {
      try {
        // req.user contains the authenticated user and token from the strategy
        const { user, token, authData, requiresPhoneVerification } = req.user;
        
        // Extract source from state parameter
        let source = 'browser'; // Default to browser
        try {
          if (req.query.state) {
            const stateData = JSON.parse(Buffer.from(req.query.state, 'base64').toString());
            source = stateData.source || 'browser';
          }
        } catch (stateError) {
          console.error('Error parsing state parameter:', stateError);
        }
        
        // Determine if we should use app deep linking based on the source parameter
        const useAppDeepLink = source === 'app';
        
        // Get the appropriate redirect URL
        let baseRedirectUrl;
        if (useAppDeepLink) {
          // Use deep linking for mobile app
          baseRedirectUrl = 'finmate://auth/callback';
        } else {
          // Use web URL for browser
          baseRedirectUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/callback`;
        }
        
        if (requiresPhoneVerification) {
          // Redirect to phone verification page with auth data
          const redirectUrl = useAppDeepLink
            ? `finmate://auth/phone-verification?authData=${authData}`
            : `${process.env.FRONTEND_URL || 'http://localhost:5173'}/auth/phone-verification?authData=${authData}`;
          
          res.redirect(redirectUrl);
        } else {
          // Regular flow - redirect to frontend with token
          const avatarParam = user.avatar_url ? `&avatar=${encodeURIComponent(user.avatar_url)}` : '';
          const redirectUrl = `${baseRedirectUrl}?token=${token}&id=${user.id}&email=${encodeURIComponent(user.email)}&name=${encodeURIComponent(user.name)}${avatarParam}`;
          
          res.redirect(redirectUrl);
        }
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

/**
 * @swagger
 * /auth/google/phone-verification:
 *   post:
 *     summary: Add phone number verification for Google OAuth users
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - googleAuthData
 *               - phoneNumber
 *             properties:
 *               googleAuthData:
 *                 type: string
 *                 description: Google auth data from callback
 *               phoneNumber:
 *                 type: string
 *                 description: Phone number with +88 prefix
 *     responses:
 *       200:
 *         description: OTP sent for phone verification
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post('/google/phone-verification', async (req, res) => {
  try {
    const { googleAuthData, phoneNumber } = req.body;

    if (!googleAuthData || !phoneNumber) {
      return res.status(400).json({ message: 'Google auth data and phone number are required' });
    }

    // Validate phone number format
    if (phoneNumber.length !== 14 || !phoneNumber.startsWith('+8801')) {
      return res.status(400).json({ 
        message: 'Invalid phone number format. Must be a Bangladesh number with +88 prefix followed by 01 and 9 more digits (e.g., +8801788040850)' 
      });
    }

    // Check if phone number is already registered
    const { data: existingPhone } = await supabase
      .from('users')
      .select('*')
      .eq('phone_number', phoneNumber)
      .single();

    if (existingPhone) {
      return res.status(400).json({ message: 'Phone number is already registered' });
    }

    // Send OTP to the phone number
    const otpResult = await smsService.sendOTPSms(phoneNumber);

    if (!otpResult.success) {
      return res.status(400).json({ 
        message: 'Failed to send verification code', 
        error: otpResult.error 
      });
    }

    res.json({
      message: 'Verification code sent to your phone number',
      phoneNumber,
      googleAuthData
    });
  } catch (error) {
    console.error('Google phone verification error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

/**
 * @swagger
 * /auth/google/complete-registration:
 *   post:
 *     summary: Complete Google OAuth registration with phone verification
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phoneNumber
 *               - otpCode
 *               - googleAuthData
 *             properties:
 *               phoneNumber:
 *                 type: string
 *                 description: Phone number with +88 prefix
 *               otpCode:
 *                 type: string
 *                 description: OTP code received via SMS
 *               googleAuthData:
 *                 type: string
 *                 description: Google auth data from previous step
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Invalid input or verification failed
 *       500:
 *         description: Server error
 */
router.post('/google/complete-registration', async (req, res) => {
  try {
    const { phoneNumber, otpCode, googleAuthData } = req.body;

    if (!phoneNumber || !otpCode || !googleAuthData) {
      return res.status(400).json({ message: 'Phone number, OTP code, and Google auth data are required' });
    }

    console.log('Google complete registration with:', {
      phoneNumber,
      otpCode: otpCode ? '******' : null,
      googleAuthData: googleAuthData ? `${googleAuthData.substring(0, 20)}...` : null
    });

    // Verify OTP
    const verificationResult = await smsService.verifyOTP(phoneNumber, otpCode);

    if (!verificationResult.success) {
      return res.status(400).json({ 
        message: verificationResult.message, 
        remainingAttempts: verificationResult.remainingAttempts 
      });
    }

    // Decode Google auth data
    let decodedData;
    try {
      decodedData = jwt.verify(googleAuthData, process.env.JWT_SECRET);
      console.log('Decoded Google auth data:', {
        id: decodedData.id,
        email: decodedData.email,
        name: decodedData.name,
        isNewUser: decodedData.isNewUser
      });
    } catch (jwtError) {
      console.error('JWT verification error:', jwtError);
      return res.status(400).json({ message: 'Invalid or expired Google auth data' });
    }

    let userId;
    let userData;

    // Check if this is a new user or existing user
    if (decodedData.isNewUser) {
      console.log('Creating new user with Google data');
      // Create a new user
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert([
          { 
            email: decodedData.email, 
            name: decodedData.name, 
            avatar_url: decodedData.avatar_url, // Include Google profile picture
            password: '', // Empty password for OAuth users
            phone_number: phoneNumber 
          }
        ])
        .select();

      if (createError) {
        console.error('Error creating user:', createError);
        return res.status(500).json({ message: 'Error creating user', error: createError });
      }

      userId = newUser[0].id;
      userData = newUser[0];
      console.log('New user created with ID:', userId);
    } else {
      console.log('Updating existing user with ID:', decodedData.id);
      // Update existing user
      const { data: updatedUser, error: updateError } = await supabase
        .from('users')
        .update({ 
          phone_number: phoneNumber,
          avatar_url: decodedData.avatar_url // Update with Google profile picture
        })
        .eq('id', decodedData.id)
        .select();

      if (updateError) {
        console.error('Error updating user:', updateError);
        return res.status(500).json({ message: 'Error updating user', error: updateError });
      }

      userId = updatedUser[0].id;
      userData = updatedUser[0];
      console.log('User updated with ID:', userId);
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: userId, email: userData.email },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('Authentication successful, returning user data and token');
    res.status(201).json({
      success: true,
      id: userId,
      name: userData.name,
      email: userData.email,
      phoneNumber: userData.phone_number,
      avatar_url: userData.avatar_url, // Include avatar URL in response
      token
    });
  } catch (error) {
    console.error('Google registration completion error:', error);
    res.status(500).json({ 
      success: false,
      message: 'Server error', 
      error: error.message 
    });
  }
});

module.exports = router; 