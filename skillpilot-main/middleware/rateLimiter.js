const rateLimit = require('express-rate-limit');

// Max 10 tentatives par 15 minutes sur les routes sensibles
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { message: 'Trop de tentatives, réessayez dans 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Max 5 demandes de reset par heure
exports.resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 5,
  message: { message: 'Trop de demandes de reset, réessayez dans 1 heure.' },
  standardHeaders: true,
  legacyHeaders: false,
});