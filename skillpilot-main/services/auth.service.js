const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/user.model');
const UserOauth = require('../models/userOauth.model');
const PasswordReset = require('../models/passwordReset.model');
const transporter = require('../config/mailer');

const AuthService = {

  async register({ full_name, email, password }) {
    const existing = await User.findByEmail(email);
    if (existing) throw new Error('Email déjà utilisé');
    const hashed = await bcrypt.hash(password, 10);
    const id = await User.create({ full_name, email, password: hashed });
    return User.findById(id);
  },

// services/auth.service.js

async login(email, password) {
  const user = await User.findByEmail(email);
  if (!user) throw new Error('Email ou mot de passe incorrect');

  // ✅ Plus de blocage OAuth — on tente la comparaison directement.
  // Si le compte a été créé via Google (fakePassword), bcrypt.compare
  // retournera false et on affichera le bon message.
  const match = await bcrypt.compare(password, user.password);

  if (!match) {
    // ✅ Donner un message utile si c'est un compte Google
    const oauth = await UserOauth.findByUserId(user.id);
    if (oauth) throw new Error('Ce compte utilise la connexion Google. Connectez-vous via Google.');
    throw new Error('Email ou mot de passe incorrect');
  }

  const token = jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
  const { password: _, ...safeUser } = user;
  return { user: safeUser, token };
},

  verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET);
  },

  async forgotPassword(email) {
    const user = await User.findByEmail(email);
    if (!user) return;

    const token = crypto.randomBytes(32).toString('hex');
    const expires_at = new Date(Date.now() + 60 * 60 * 1000);
    await PasswordReset.create({ user_id: user.id, token, expires_at });

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: user.email,
      subject: 'Réinitialisation de votre mot de passe — SkillPilot',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto;">
          <h2>Bonjour ${user.full_name},</h2>
          <p>Vous avez demandé à réinitialiser votre mot de passe.</p>
          <p>Cliquez sur le bouton ci-dessous. Ce lien est valable <strong>1 heure</strong>.</p>
          <a href="${resetLink}"
             style="display:inline-block; padding:12px 24px; background:#4F46E5;
                    color:#fff; border-radius:6px; text-decoration:none; margin:16px 0;">
            Réinitialiser mon mot de passe
          </a>
          <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
          <hr/>
          <small style="color:#999;">SkillPilot — Ce lien expirera dans 1 heure.</small>
        </div>
      `,
    });
  },

  async resetPassword(token, newPassword) {
    const record = await PasswordReset.findValidToken(token);
    if (!record) throw new Error('Token invalide ou expiré');
    const hashed = await bcrypt.hash(newPassword, 10);
    await User.updatePassword(record.user_id, hashed);
    await PasswordReset.markAsUsed(token);
  },

};

module.exports = AuthService;