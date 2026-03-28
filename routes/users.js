const express = require('express');
const { 
  getProfile, 
  updateProfile, 
  getStudents, 
  rateUser,
  getFreelancers 
} = require('../controllers/userController');
const auth = require('../middleware/auth');
const roleAuth = require('../middleware/roleAuth');
// Import the multer configuration
const upload = require('../config/multer'); 

const router = express.Router();

// @route  GET /api/users/profile
// @desc   Get user profile
// @access Private
router.get('/profile', auth, getProfile);

// @route  PUT /api/users/profile
// @desc   Update user profile - Now using upload.any() to handle all file uploads dynamically
// @access Private
router.put('/profile', auth, (req, res, next) => {
  console.log('=== Profile Update Request ===');
  console.log('User ID:', req.user?._id);
  
  // Use upload.any() to accept files with any field names. 
  // It populates req.files as an ARRAY.
  const uploadHandler = upload.any(); 

  uploadHandler(req, res, (err) => {
    if (err) {
      console.error('=== Multer Error ===');
      console.error('Error:', err);
      console.error('Error message:', err.message);
      console.error('==================');
      
      return res.status(400).json({ 
        message: err.message || 'File upload error',
        error: 'UPLOAD_ERROR',
        details: err.toString()
      });
    }
    
    // Manual transformation of req.files from Array to Object, 
    // to maintain compatibility with the updateProfile controller logic (e.g., req.files.resume[0])
    if (Array.isArray(req.files) && req.files.length > 0) {
      req.files = req.files.reduce((acc, file) => {
        // Ensure that each field name is an array to hold its file(s)
        if (!acc[file.fieldname]) {
          acc[file.fieldname] = [];
        }
        acc[file.fieldname].push(file);
        return acc;
      }, {});
    } else if (Array.isArray(req.files) && req.files.length === 0) {
        req.files = {}; // Explicitly set to empty object if no files arrived
    }

    console.log('Files received:', req.files ? Object.keys(req.files) : 'none');
    console.log('Body fields:', Object.keys(req.body));
    
    // Proceed to the updateProfile controller
    next();
  });
}, updateProfile); // Chaining updateProfile after Multer middleware

// @route  GET /api/users/students
// @desc   Get all students (for alumni)
// @access Private - Alumni only
router.get('/students', auth, roleAuth(['alumni']), getStudents);

// @route  GET /api/users/freelancers
// @desc   Get available freelancers for alumni
// @access Private - Alumni only
router.get('/freelancers', auth, roleAuth(['alumni']), getFreelancers);

// @route  POST /api/users/:userId/rate
// @desc   Rate a user
// @access Private
router.post('/:userId/rate', auth, rateUser);

module.exports = router;