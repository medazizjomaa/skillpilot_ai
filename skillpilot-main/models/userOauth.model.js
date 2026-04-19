const pool = require('../config/db');

const UserOauth = {

  // Trouver un compte OAuth par provider + provider_id
  async findByProvider(provider, provider_id) {
    const [rows] = await pool.query(
      `SELECT uo.*, u.id as user_id, u.full_name, u.email, u.created_at
       FROM user_oauth uo
       JOIN users u ON u.id = uo.user_id
       WHERE uo.provider = ? AND uo.provider_id = ?`,
      [provider, provider_id]
    );
    return rows[0];
  },

  // Lier un compte OAuth à un user existant
  async create({ user_id, provider, provider_id, avatar }) {
    const [result] = await pool.query(
      'INSERT INTO user_oauth (user_id, provider, provider_id, avatar) VALUES (?, ?, ?, ?)',
      [user_id, provider, provider_id, avatar]
    );
    return result.insertId;
  },
  // Trouver oauth par user_id
async findByUserId(user_id) {
  const [rows] = await pool.query(
    'SELECT * FROM user_oauth WHERE user_id = ?',
    [user_id]
  );
  return rows[0];
},

};

module.exports = UserOauth;