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

        // Sign-up phone OTP disabled: log in existing user or create Google user directly
        let userRecord = existingUser;
        let isNewUser = false;

        if (userRecord) {
          if (picture && picture !== userRecord.avatar_url) {
            const { error: updateError } = await supabase
              .from('users')
              .update({ avatar_url: picture })
              .eq('id', userRecord.id);

            if (!updateError) {
              userRecord.avatar_url = picture;
            }
          }
        } else {
          const { data: createdUsers, error: createError } = await supabase
            .from('users')
            .insert([
              {
                email,
                name,
                avatar_url: picture,
                password: '',
                phone_number: null,
              }
            ])
            .select();

          if (createError || !createdUsers || !createdUsers[0]) {
            console.error('Error creating Google user:', createError);
            return done(createError || new Error('Failed to create user'));
          }

          userRecord = createdUsers[0];
          isNewUser = true;
        }

        const token = jwt.sign(
          { id: userRecord.id, email: userRecord.email },
          process.env.JWT_SECRET,
          { expiresIn: '30d' }
        );

        return done(null, {
          user: userRecord,
          token,
          isNewUser,
          requiresPhoneVerification: false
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