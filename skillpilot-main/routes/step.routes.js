const router   = require('express').Router();
const step     = require('../controllers/step.controller');
const protect  = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { toggleRules } = require('../middleware/validator');

router.patch('/:id/toggle', protect, toggleRules, validate, step.toggle);

module.exports = router;