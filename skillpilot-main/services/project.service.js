const pool = require('../config/db');
const Project = require('../models/project.model');
const Step = require('../models/step.model');

const ProjectService = {
  async createProjectWithSteps(user_id, { career_goal, project_title, project_description, steps }) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [projResult] = await conn.query(
        'INSERT INTO projects (user_id, career_goal, project_title, project_description, total_steps) VALUES (?,?,?,?,?)',
        [user_id, career_goal, project_title, project_description, steps.length]
      );
      const project_id = projResult.insertId;
      const stepValues = steps.map((s, i) => [project_id, i + 1, s.step_title, s.step_description]);
      await conn.query('INSERT INTO steps (project_id, step_number, step_title, step_description) VALUES ?', [stepValues]);
      await conn.commit();
      return project_id;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async getProjectWithSteps(project_id) {
    const project = await Project.findById(project_id);
    if (!project) throw new Error('Projet introuvable');
    const steps = await Step.findByProjectId(project_id);
    return { ...project, steps };
  },

  async recalculateProgress(project_id) {
    const steps = await Step.findByProjectId(project_id);
    const done = steps.filter(s => s.is_done).length;
    const total = steps.length;
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;
    const nextStep = steps.find(s => !s.is_done);
    const current_step = nextStep ? nextStep.step_number : total;
    const status = done === total ? 'completed' : 'in_progress';
    await Project.updateProgress(project_id, { progress, current_step, status });
    return { progress, current_step, status };
  },
};

module.exports = ProjectService;