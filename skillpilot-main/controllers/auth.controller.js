const AuthService = require('../services/auth.service');
const jwt = require('jsonwebtoken');

exports.register = async (req, res, next) => {
  try {
    const { full_name, email, password } = req.body;
    if (!full_name || !email || !password)
      return res.status(400).json({ message: 'Champs manquants' });
    const user = await AuthService.register({ full_name, email, password });
    const { token } = await AuthService.login(email, password);
    res.status(201).json({ user, token });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Champs manquants' });
    const result = await AuthService.login(email, password);
    res.json(result);
  } catch (err) { next(err); }
};

exports.me = async (req, res, next) => {
  try {
    const User = require('../models/user.model');
    const user = await User.findById(req.user.id);
    res.json(user);
  } catch (err) { next(err); }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email requis' });
    await AuthService.forgotPassword(email);
    res.json({ message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' });
  } catch (err) { next(err); }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ message: 'Token et mot de passe requis' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Mot de passe trop court (min 6 caractères)' });
    await AuthService.resetPassword(token, password);
    res.json({ message: 'Mot de passe réinitialisé avec succès.' });
  } catch (err) { next(err); }
};

// ✅ accolade fermante bien placée ici
exports.googleCallback = (req, res) => {
  try {
    const user  = req.user;
    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.redirect(`${process.env.FRONTEND_URL}/auth/google/success?token=${token}`);
  } catch (err) {
    res.redirect(`${process.env.FRONTEND_URL}/auth/google/error`);
  }
};

// ✅ logout bien séparé
exports.logout = (req, res) => {
  req.logout((err) => {
    if (err) return res.status(500).json({ message: 'Erreur lors du logout' });
    req.session.destroy((err) => {
      if (err) return res.status(500).json({ message: 'Erreur lors de la destruction de session' });
      res.json({ message: 'Déconnecté avec succès' });
    });
  });
};