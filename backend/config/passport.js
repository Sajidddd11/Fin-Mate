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

        let user = existingUser;

        // If user doesn't exist, create a new one
        if (!user) {
          console.log('Creating new user from Google login:', email);
          
          const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert([
              { 
                email, 
                name, 
                password: '' // Empty password for OAuth users
              }
            ])
            .select();

          if (createError) {
            console.error('Error creating user:', createError);
            return done(createError);
          }

          user = newUser[0];
        }

        // Generate JWT token
        const token = jwt.sign(
          { id: user.id, email: user.email },
          process.env.JWT_SECRET,
          { expiresIn: '30d' }
        );

        // Return user and token
        return done(null, { 
          user, 
          token 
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