const pool = require('../config/db');

const PasswordReset = {
  // Créer un token de reset
  async create({ user_id, token, expires_at }) {
    // Supprimer les anciens tokens de cet utilisateur
    await pool.query('DELETE FROM password_resets WHERE user_id = ?', [user_id]);
    await pool.query(
      'INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)',
      [user_id, token, expires_at]
    );
  },

  // Trouver un token valide (non expiré, non utilisé)
  async findValidToken(token) {
    const [rows] = await pool.query(
      `SELECT pr.*, u.email, u.full_name 
       FROM password_resets pr
       JOIN users u ON u.id = pr.user_id
       WHERE pr.token = ? 
         AND pr.expires_at > NOW() 
         AND pr.used = 0`,
      [token]
    );
    return rows[0];
  },

  // Marquer le token comme utilisé
  async markAsUsed(token) {
    await pool.query(
      'UPDATE password_resets SET used = 1 WHERE token = ?',
      [token]
    );
  },
  // Ajouter à la fin de l'objet PasswordReset, avant module.exports
async deleteExpired() {
  await pool.query(
    'DELETE FROM password_resets WHERE expires_at < NOW() OR used = 1'
  );
},
};

module.exports = PasswordReset;