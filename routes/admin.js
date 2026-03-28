const express = require('express');
const {
  getDashboardStats,
  getPendingUsers,
  updateUserApproval,
  getAllUsers,
  deleteUser
} = require('../controllers/adminController');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth'); // FIXED: Using roleAuth middleware

const router = express.Router();

// @route   GET /api/admin/stats
// @desc    Get dashboard stats
// @access  Private - Admin only
router.get('/stats', auth, roleAuth(['admin']), getDashboardStats);

// @route   GET /api/admin/pending-users
// @desc    Get pending users
// @access  Private - Admin only
router.get('/pending-users', auth, roleAuth(['admin']), getPendingUsers);

// @route   PUT /api/admin/users/:userId/approval
// @desc    Approve/reject user
// @access  Private - Admin only
router.put('/users/:userId/approval', auth, roleAuth(['admin']), updateUserApproval);

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private - Admin only
router.get('/users', auth, roleAuth(['admin']), getAllUsers);

// @route   DELETE /api/admin/users/:userId
// @desc    Delete user
// @access  Private - Admin only
router.delete('/users/:userId', auth, roleAuth(['admin']), deleteUser);

module.exports = router;