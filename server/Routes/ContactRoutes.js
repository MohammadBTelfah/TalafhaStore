const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const { createContactMessage, listMessages } = require('../Controllers/contactusController');
const AdminAuth = require('../middleware/adminAuth');
const { emailLimiter } = require('../middleware/security');

const validate = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name is too short'),
  body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
  body('phone').optional().trim().isLength({ max: 30 }),
  body('subject').trim().isLength({ min: 3, max: 150 }).withMessage('Subject is required'),
  body('message').trim().isLength({ min: 10, max: 5000 }).withMessage('Message is too short'),
];

// Runs AFTER the validate chain so the result is actually populated.
const handleValidation = (req, res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) return res.status(400).json({ ok: false, errors: result.array() });
  next();
};

router.post('/create', emailLimiter, validate, handleValidation, createContactMessage);
router.get('/list', AdminAuth, listMessages);

module.exports = router;
