const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const supabase = require('./supabase');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

// Only configure Google Strategy if credentials are available
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:5000/api/auth/google/callback"
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        console.log('Google profile:', profile);
        
        // Extract user information from Google profile
        const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
        const name = profile.displayName || '';
        const picture = profile.photos && profile.photos[0] ? profile.photos[0].value : null;
        
        if (!email) {
          return done(new Error('No email found in Google profile'));
        }

        // Check if user exists in your database
        const { data: existingUser, error: fetchError } = await supabase
          .from('users')
          .select('*')
          .eq('email', email)
          .single();

        if (fetchError && fetchError.code !== 'PGRST116') {
          console.error('Error fetching user:', fetchError);
          return done(fetchError);
        }

        // If user exists and has phone number, proceed with normal login
        if (existingUser && existingUser.phone_number) {
          // Update user's profile picture if available from Google
          if (picture && picture !== existingUser.avatar_url) {
            const { error: updateError } = await supabase
              .from('users')
              .update({ avatar_url: picture })
              .eq('id', existingUser.id);
            
            if (!updateError) {
              existingUser.avatar_url = picture;
            }
          }
          
          // Generate JWT token
          const token = jwt.sign(
            { id: existingUser.id, email: existingUser.email },
            process.env.JWT_SECRET,
            { expiresIn: '30d' }
          );

          return done(null, { 
            user: existingUser, 
            token,
            isNewUser: false
          });
        }
        
        // If user exists but doesn't have phone number, or if user doesn't exist
        // Create temporary user data or get existing user data
        const userData = existingUser || {
          email,
          name,
          avatar_url: picture, // Include Google profile picture
          password: '', // Empty password for OAuth users
          isNewRegistration: true
        };
        
        // Create a temporary token with user data for the frontend to complete registration with phone verification
        const authData = jwt.sign(
          { 
            id: existingUser ? existingUser.id : null,
            email, 
            name,
            avatar_url: picture, // Include Google profile picture
            isNewUser: !existingUser
          },
          process.env.JWT_SECRET,
          { expiresIn: '15m' }
        );

        // Return auth data for phone verification
        return done(null, { 
          user: userData, 
          token: null, // No token yet - will be generated after phone verification
          authData, // Temporary auth data for phone verification
          requiresPhoneVerification: true
        });
      } catch (error) {
        console.error('Error in Google authentication:', error);
        return done(error);
      }
    }
  ));
} else {
  console.warn('Google OAuth credentials not found. Google authentication is disabled.');
}

// Serialize and deserialize user (required for sessions if used)
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

module.exports = passport; 