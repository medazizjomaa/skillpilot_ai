const router   = require('express').Router();
const project  = require('../controllers/project.controller');
const protect  = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const { projectRules, projectIdRules } = require('../middleware/validator');

router.use(protect);
router.post('/',    projectRules,   validate, project.create);
router.get('/',                               project.getAll);
router.get('/:id',  projectIdRules, validate, project.getOne);

module.exports = router;