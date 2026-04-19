const Step = require('../models/step.model');
const Project = require('../models/project.model');
const ProjectService = require('../services/project.service');

exports.toggle = async (req, res, next) => {
  try {
    const step = await Step.findById(req.params.id);
    if (!step) return res.status(404).json({ message: 'Step introuvable' });

    // ✅ Vérifier que le projet du step appartient à l'utilisateur connecté
    const project = await Project.findById(step.project_id);
    if (!project || project.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Accès refusé' });
    }

    await Step.toggleDone(step.id, !step.is_done);
    const progress = await ProjectService.recalculateProgress(step.project_id);
    res.json({ step_id: step.id, is_done: !step.is_done, ...progress });
  } catch (err) { next(err); }
};