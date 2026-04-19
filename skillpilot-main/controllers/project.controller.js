const ProjectService = require('../services/project.service');
const Project = require('../models/project.model');

exports.create = async (req, res, next) => {
  try {
    const { career_goal, project_title, project_description, steps } = req.body;
    if (!career_goal || !steps?.length) return res.status(400).json({ message: 'Données manquantes' });
    const project_id = await ProjectService.createProjectWithSteps(req.user.id, { career_goal, project_title, project_description, steps });
    const project = await ProjectService.getProjectWithSteps(project_id);
    res.status(201).json(project);
  } catch (err) { next(err); }
};

exports.getAll = async (req, res, next) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 10;
    const result = await Project.findByUserId(req.user.id, page, limit);
    res.json(result);
  } catch (err) { next(err); }
};

exports.getOne = async (req, res, next) => {
  try {
    const project = await ProjectService.getProjectWithSteps(req.params.id);
    // ✅ Vérifier que le projet appartient à l'utilisateur connecté
    if (project.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Accès refusé' });
    }
    res.json(project);
  } catch (err) { next(err); }
};