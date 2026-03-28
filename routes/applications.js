const express = require('express');
const {
  applyForJob,
  getMyApplications,
  getApplicationStats, // Add this import
  getJobApplications,
  updateApplicationStatus,
  rateApplication
} = require('../controllers/applicationController');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

const router = express.Router();

// @route  POST /api/applications
// @desc   Apply for job
// @access Private - Student only
router.post('/', auth, roleAuth(['student']), applyForJob);

// @route  GET /api/applications/my
// @desc   Get my applications
// @access Private - Student only
router.get('/my', auth, roleAuth(['student']), getMyApplications);

// @route  GET /api/applications/stats
// @desc   Get application statistics for student dashboard
// @access Private - Student only
router.get('/stats', auth, roleAuth(['student']), getApplicationStats);

// @route  GET /api/applications/job/:jobId
// @desc   Get applications for a job
// @access Private - Alumni only
router.get('/job/:jobId', auth, roleAuth(['alumni']), getJobApplications);

// @route  PUT /api/applications/:applicationId/status
// @desc   Update application status
// @access Private - Alumni only
router.put('/:applicationId/status', auth, roleAuth(['alumni']), updateApplicationStatus);

// @route  POST /api/applications/:applicationId/rate
// @desc   Rate application
// @access Private - Alumni only
router.post('/:applicationId/rate', auth, roleAuth(['alumni']), rateApplication);

module.exports = router;