const AuthService = require('../services/auth.service');

module.exports = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token manquant' });
  }
  try {
    const token = header.split(' ')[1];
    req.user = AuthService.verifyToken(token);
    next();
  } catch {
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }
};