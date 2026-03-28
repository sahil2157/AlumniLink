const express = require('express');
const {
  getJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  getMyJobs
} = require('../controllers/jobController');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');

const router = express.Router();

// @route   GET /api/jobs
// @desc    Get all jobs
// @access  Private
router.get('/', auth, getJobs);

// @route   GET /api/jobs/my
// @desc    Get my jobs (Alumni)
// @access  Private - Alumni only
router.get('/my', auth, roleAuth(['alumni']), getMyJobs);

// @route   GET /api/jobs/:id
// @desc    Get single job
// @access  Private
router.get('/:id', auth, getJob);

// @route   POST /api/jobs
// @desc    Create job
// @access  Private - Alumni only
router.post('/', auth, roleAuth(['alumni']), createJob);

// @route   PUT /api/jobs/:id
// @desc    Update job
// @access  Private - Alumni only
router.put('/:id', auth, roleAuth(['alumni']), updateJob);

// @route   DELETE /api/jobs/:id
// @desc    Delete job
// @access  Private - Alumni only
router.delete('/:id', auth, roleAuth(['alumni']), deleteJob);

module.exports = router;