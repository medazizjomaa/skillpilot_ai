const { body, param } = require('express-validator');

exports.registerRules = [
  body('full_name')
    .trim()
    .notEmpty().withMessage('Nom requis')
    .isLength({ max: 150 }).withMessage('Nom trop long (max 150 caractères)'),
  body('email')
    .isEmail().withMessage('Email invalide')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Minimum 8 caractères')
    .matches(/[A-Z]/).withMessage('Au moins une majuscule')
    .matches(/[a-z]/).withMessage('Au moins une minuscule')
    .matches(/[0-9]/).withMessage('Au moins un chiffre')
    .matches(/[@$!%*?&]/).withMessage('Au moins un caractère spécial (@$!%*?&)'),
];

// ... reste du fichier inchangé (loginRules, projectRules, etc.)

exports.loginRules = [
  body('email')
    .isEmail().withMessage('Email invalide')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Mot de passe requis'),
];

exports.forgotPasswordRules = [
  body('email')
    .isEmail().withMessage('Email invalide')
    .normalizeEmail(),
];

exports.resetPasswordRules = [
  body('token')
    .notEmpty().withMessage('Token requis'),
  body('password')
    .isLength({ min: 8 }).withMessage('Minimum 8 caractères')
    .matches(/[A-Z]/).withMessage('Au moins une majuscule')
    .matches(/[a-z]/).withMessage('Au moins une minuscule')
    .matches(/[0-9]/).withMessage('Au moins un chiffre')
    .matches(/[@$!%*?&]/).withMessage('Au moins un caractère spécial (@$!%*?&)'),
];

exports.projectRules = [
  body('career_goal')
    .trim()
    .notEmpty().withMessage('Objectif de carrière requis')
    .isLength({ max: 150 }).withMessage('Objectif trop long (max 150 caractères)'),
  body('project_title')
    .trim()
    .notEmpty().withMessage('Titre du projet requis'),
  body('project_description')
    .optional()
    .trim(),
  body('steps')
    .isArray({ min: 1 }).withMessage('Au moins une étape est requise'),
  body('steps.*.step_title')
    .trim()
    .notEmpty().withMessage('Titre de chaque étape requis'),
  body('steps.*.step_description')
    .optional()
    .trim(),
];

exports.evaluateRules = [
  body('score')
    .isInt({ min: 0, max: 100 }).withMessage('Score entre 0 et 100'),
  body('feedback')
    .trim()
    .notEmpty().withMessage('Feedback requis'),
  body('linkedin_post')
    .optional()
    .trim(),
];

exports.toggleRules = [
  param('id')
    .isInt({ min: 1 }).withMessage('ID invalide'),
];

exports.projectIdRules = [
  param('id')
    .isInt({ min: 1 }).withMessage('ID invalide'),
];

