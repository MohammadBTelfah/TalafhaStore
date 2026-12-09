const express = require('express');
const router = express.Router();
const passport = require('passport');
const multer = require('multer');
const userController = require('../Controllers/userController');
const auth = require('../middleware/authMiddleware');
const AdminAuth = require('../middleware/adminAuth');
const { authLimiter, emailLimiter } = require('../middleware/security');
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// إعدادات رفع الصور
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 }, // 5MB
  fileFilter: (_req, file, cb) =>
    cb(null, /^image\/(jpe?g|png|webp|gif)$/.test(file.mimetype)),
});


/* ========== ✅ Auth Routes ========== */
router.post('/register', authLimiter, upload.single('profileImage'), userController.register);
router.post('/login', authLimiter, userController.login);
router.get('/profile', auth , userController.getUserProfile);
router.put('/update-profile', auth, upload.single('profileImage'), userController.updateUserProfile);
router.post('/change-password', auth, userController.changePassword);
router.delete('/delete/:id', AdminAuth, userController.deleteUser);
router.post('/check-username', authLimiter, userController.checkUsername);
router.get('/get-all-user', AdminAuth, userController.getAllUsers);
router.put('/update/:id', AdminAuth, upload.single('profileImage'), userController.updateAnyUserByAdmin);



/* ========== ✅ Password Reset & Email ========== */
// طلب رابط إعادة تعيين الباسورد
router.post('/request-password-reset', emailLimiter, userController.requestPasswordReset);

// تنفيذ إعادة تعيين الباسورد
router.post('/reset-password', authLimiter, userController.resetPassword);

router.post('/verify-reset-token', userController.verifyResetToken);

router.get('/verify-email', userController.verifyEmail);



/* ========== ✅ Admin ========== */
router.get('/get-all', AdminAuth, userController.getAllUsers);

/* ========== ✅ Google Login ========== */
// 1. بدء المصادقة مع Google
router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

// 2. بعد المصادقة، استلام البيانات والرد
// بعد المصادقة
router.get(
  '/google/callback',
  passport.authenticate('google', {
    failureRedirect: `${FRONTEND_URL}/login`,
    session: false, // اختياري إذا ما بتستخدم جلسات
  }),
  async (req, res) => {
    try {
      const jwt = require('jsonwebtoken');
      const token = jwt.sign(
        { id: req.user._id, role: req.user.role },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );

      const role = req.user.role || 'user';
      // وجه للفرونت (Vercel بالإنتاج)
      res.redirect(`${FRONTEND_URL}/oauth-success?token=${encodeURIComponent(token)}&role=${role}`);
    } catch (err) {
      console.error('🔴 Redirect error after Google login:', err);
      res.redirect(`${FRONTEND_URL}/login`);
    }
  }
);



module.exports = router;
