const Project = require('../models/project.model');
const AiLog   = require('../models/aiLog.model');

exports.evaluate = async (req, res, next) => {
  try {
    const { score, feedback, linkedin_post } = req.body;
    const project_id = req.params.id;

    const project = await Project.findById(project_id);
    if (!project) return res.status(404).json({ message: 'Projet introuvable' });
    if (project.user_id !== req.user.id)
      return res.status(403).json({ message: 'Accès refusé' });

    await Project.updateScore(project_id, score);
    await AiLog.create({
      project_id,
      input_text: 'completed_steps',
      ai_output: JSON.stringify({ score, feedback, linkedin_post }),
      type: 'evaluate',
    });

    res.json({ score, feedback, linkedin_post });
  } catch (err) { next(err); }
};

// ✅ Nouveau — récupérer l'évaluation
exports.getEvaluation = async (req, res, next) => {
  try {
    const project_id = req.params.id;

    const project = await Project.findById(project_id);
    if (!project) return res.status(404).json({ message: 'Projet introuvable' });
    if (project.user_id !== req.user.id)
      return res.status(403).json({ message: 'Accès refusé' });

    const logs = await AiLog.findByProjectId(project_id);

    if (!logs.length)
      return res.status(404).json({ message: 'Aucune évaluation trouvée' });

    // Retourner la dernière évaluation
    const last = logs[0];
    const data = JSON.parse(last.ai_output);

    res.json({
      project_id: parseInt(project_id),
      score: project.score,
      feedback: data.feedback,
      linkedin_post: data.linkedin_post,
      evaluated_at: last.created_at,
    });
  } catch (err) { next(err); }
};