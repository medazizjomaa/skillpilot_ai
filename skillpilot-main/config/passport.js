const passport   = require('passport');
const { Strategy: GoogleStrategy } = require('passport-google-oauth20');
const User       = require('../models/user.model');
const UserOauth  = require('../models/userOauth.model');

passport.use(new GoogleStrategy(
  {
    clientID:     process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL:  process.env.GOOGLE_CALLBACK_URL,
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      const provider    = 'google';
      const provider_id = profile.id;
      const email       = profile.emails[0].value;
      const full_name   = profile.displayName;
      const avatar      = profile.photos?.[0]?.value || null;

      // 1. Chercher un compte OAuth existant
      let oauth = await UserOauth.findByProvider(provider, provider_id);
      if (oauth) {
        // Déjà connecté via Google → retourner le user
        const user = await User.findById(oauth.user_id);
        return done(null, user);
      }

      // 2. Chercher un compte classique avec le même email
      let user = await User.findByEmail(email);

      if (user) {
        // Lier le compte Google au compte classique existant
        await UserOauth.create({ user_id: user.id, provider, provider_id, avatar });
      } else {
        // 3. Créer un nouveau compte user + liaison OAuth
        const newUserId = await User.createWithoutPassword({ full_name, email });
        await UserOauth.create({ user_id: newUserId, provider, provider_id, avatar });
        user = await User.findById(newUserId);
      }

      return done(null, user);
    } catch (err) {
      return done(err, null);
    }
  }
));

passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;