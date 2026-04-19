const router   = require('express').Router();
const passport = require('../config/passport');
const auth     = require('../controllers/auth.controller');
const protect  = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { authLimiter, resetLimiter } = require('../middleware/rateLimiter');
const {
  registerRules,
  loginRules,
  forgotPasswordRules,
  resetPasswordRules,
} = require('../middleware/validator');

// ✅ Toutes les routes avec validation
router.post('/register',        authLimiter,  registerRules,       validate, auth.register);
router.post('/login',           authLimiter,  loginRules,          validate, auth.login);
router.get('/me',               protect,                                     auth.me);
router.post('/forgot-password', resetLimiter, forgotPasswordRules, validate, auth.forgotPassword);
router.post('/reset-password',  resetLimiter, resetPasswordRules,  validate, auth.resetPassword);
router.post('/logout',          protect,                                     auth.logout);

// Google OAuth
router.get('/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);
router.get('/google/callback',
  passport.authenticate('google', { failureRedirect: '/api/auth/google/failure' }),
  auth.googleCallback
);
router.get('/google/failure', (req, res) => {
  res.status(401).json({ message: 'Authentification Google échouée' });
});

module.exports = router;