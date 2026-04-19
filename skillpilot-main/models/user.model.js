const pool = require('../config/db');

const User = {
  async findByEmail(email) {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0];
  },

  async findById(id) {
    const [rows] = await pool.query(
      'SELECT id, full_name, email, created_at FROM users WHERE id = ?', [id]
    );
    return rows[0];
  },

  async create({ full_name, email, password }) {
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
      [full_name, email, password]
    );
    return result.insertId;
  },

  async updatePassword(id, hashedPassword) {
    await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
  },

  // ✅ Nouveau — Créer un user via Google (password vide hashé)
  async createWithoutPassword({ full_name, email }) {
    const bcrypt = require('bcrypt');
    // Mot de passe aléatoire inutilisable (l'user se connecte via Google)
    const fakePassword = await bcrypt.hash(Math.random().toString(36), 10);
    const [result] = await pool.query(
      'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
      [full_name, email, fakePassword]
    );
    return result.insertId;
  },
};

module.exports = User;