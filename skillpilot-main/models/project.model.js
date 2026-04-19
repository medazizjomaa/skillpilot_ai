const pool = require('../config/db');

const Project = {
  async create({ user_id, career_goal, project_title, project_description, total_steps }) {
    const [result] = await pool.query(
      'INSERT INTO projects (user_id, career_goal, project_title, project_description, total_steps) VALUES (?,?,?,?,?)',
      [user_id, career_goal, project_title, project_description, total_steps]
    );
    return result.insertId;
  },
async findByUserId(user_id, page = 1, limit = 10) {
  const offset = (page - 1) * limit;
  const [rows] = await pool.query(
    'SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [user_id, limit, offset]
  );
  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) as total FROM projects WHERE user_id = ?',
    [user_id]
  );
  return { projects: rows, total, page, limit, pages: Math.ceil(total / limit) };
},
  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
    return rows[0];
  },
  async updateProgress(id, { progress, current_step, status }) {
    await pool.query(
      'UPDATE projects SET progress = ?, current_step = ?, status = ? WHERE id = ?',
      [progress, current_step, status, id]
    );
  },
  async updateScore(id, score) {
    await pool.query('UPDATE projects SET score = ?, status = "completed" WHERE id = ?', [score, id]);
  },
};

module.exports = Project;