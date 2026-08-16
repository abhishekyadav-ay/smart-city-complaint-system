const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const {
  login,
  createAdmin,
  verifyToken,
  listAdmins,
  createStaffAdmin,
  resetAdminPassword,
  toggleAdminStatus,
} = require('../controllers/authController');
const auth = require('../middleware/auth');
const superAdmin = require('../middleware/superAdmin');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
});

router.post('/login', loginLimiter, login);
router.post('/register', createAdmin);
router.get('/verify', auth, verifyToken);

router.get('/admins', auth, superAdmin, listAdmins);
router.post('/admins', auth, superAdmin, createStaffAdmin);
router.put('/admins/:id/password', auth, superAdmin, resetAdminPassword);
router.patch('/admins/:id/status', auth, superAdmin, toggleAdminStatus);

module.exports = router;
