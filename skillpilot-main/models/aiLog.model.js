const pool = require('../config/db');

const AiLog = {
  async create({ project_id, input_text, ai_output, type }) {
    await pool.query(
      'INSERT INTO ai_logs (project_id, input_text, ai_output, type) VALUES (?,?,?,?)',
      [project_id, input_text, ai_output, type]
    );
  },

  async findByProjectId(project_id) {
    const [rows] = await pool.query(
      'SELECT * FROM ai_logs WHERE project_id = ? ORDER BY created_at DESC',
      [project_id]
    );
    return rows;
  },
};

module.exports = AiLog;