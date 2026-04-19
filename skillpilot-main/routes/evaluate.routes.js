const router   = require('express').Router({ mergeParams: true });
const protect  = require('../middleware/authMiddleware');
const evaluate = require('../controllers/evaluate.controller');
const validate = require('../middleware/validate');
const { evaluateRules, projectIdRules } = require('../middleware/validator');

router.post('/:id/evaluate', protect, projectIdRules, evaluateRules, validate, evaluate.evaluate);

// ✅ Nouvelle route
router.get('/:id/evaluation', protect, projectIdRules, validate, evaluate.getEvaluation);

module.exports = router;