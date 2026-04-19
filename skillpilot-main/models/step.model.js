const pool = require('../config/db');

const Step = {
  async bulkCreate(steps) {
    const values = steps.map(s => [s.project_id, s.step_number, s.step_title, s.step_description]);
    await pool.query(
      'INSERT INTO steps (project_id, step_number, step_title, step_description) VALUES ?',
      [values]
    );
  },
  async findByProjectId(project_id) {
    const [rows] = await pool.query(
      'SELECT * FROM steps WHERE project_id = ? ORDER BY step_number ASC',
      [project_id]
    );
    return rows;
  },
  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM steps WHERE id = ?', [id]);
    return rows[0];
  },
  async toggleDone(id, is_done) {
    await pool.query('UPDATE steps SET is_done = ? WHERE id = ?', [is_done, id]);
  },
};

module.exports = Step;