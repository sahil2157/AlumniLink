const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { validatePassword } = require('../utils/passwordValidator');

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '7d'
  });
};

// --- Register Admin with Secret Key ---
const registerAdmin = async (req, res) => {
  try {
    const { name, email, password, secretKey } = req.body;
    const role = 'admin'; // Hardcode role for this dedicated function

    // SECURITY: Verify admin secret key
    if (!secretKey || secretKey !== process.env.ADMIN_SECRET_KEY) {
      return res.status(403).json({ 
        message: 'Invalid admin secret key. Access denied.' 
      });
    }

    // Check if email is from allowed domain
    if (!email.endsWith('@apsit.edu.in')) {
      return res.status(400).json({ 
        message: 'Only @apsit.edu.in email addresses are allowed to register' 
      });
    }

    // Validate password strength
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      return res.status(400).json({ 
        message: 'Password validation failed', 
        errors: passwordCheck.errors 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Create new admin user (auto-approved)
    const user = new User({
      name,
      email,
      password,
      role,
      isApproved: true // Admins are auto-approved
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Admin registered successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved
      }
    });
  } catch (error) {
    console.error('Admin registration error:', error);
    res.status(500).json({ message: 'Server error during admin registration' });
  }
};

// Register user (Student/Alumni)
const register = async (req, res) => {
  try {
    const { name, email, password, role, graduationYear, branch } = req.body;

    // VALIDATION: Ensure role is only student or alumni
    if (role === 'admin') {
        return res.status(400).json({ message: 'Use the dedicated admin registration route' });
    }
    if (role !== 'student' && role !== 'alumni') {
        return res.status(400).json({ message: 'Invalid role provided' });
    }
    
    // Check if email is from allowed domain
    if (!email.endsWith('@apsit.edu.in')) {
      return res.status(400).json({ 
        message: 'Only @apsit.edu.in email addresses are allowed to register' 
      });
    }

    // Validate password strength
    const passwordCheck = validatePassword(password);
    if (!passwordCheck.isValid) {
      return res.status(400).json({ 
        message: 'Password validation failed', 
        errors: passwordCheck.errors 
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Create new user (not approved by default)
    const user = new User({
      name,
      email,
      password,
      role,
      graduationYear,
      branch,
      isApproved: false // Student/Alumni need manual approval
    });

    await user.save();

    const token = generateToken(user._id);

    res.status(201).json({
      message: 'Registration successful! Please wait for admin approval.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isApproved: user.isApproved
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check domain
    if (!email.endsWith('@apsit.edu.in')) {
      return res.status(400).json({ 
        message: 'Only @apsit.edu.in email addresses can login' 
      });
    }

    const user = await User.findOne({ email }).populate('ratings.rater', 'name');
    
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    // Return complete user data on login
    const userData = user.toObject();
    delete userData.password;

    // Fix file paths
    if (userData.profilePicture) {
      userData.profilePicture = userData.profilePicture.replace(/\\/g, '/');
    }
    if (userData.resume) {
      userData.resume = userData.resume.replace(/\\/g, '/');
    }

    res.json({
      message: 'Login successful',
      token,
      user: userData
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login' });
  }
};

// Get current user
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('ratings.rater', 'name');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userData = user.toObject();
    if (userData.profilePicture) {
      userData.profilePicture = userData.profilePicture.replace(/\\/g, '/');
    }
    if (userData.resume) {
      userData.resume = userData.resume.replace(/\\/g, '/');
    }

    res.json(userData);
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  register,
  login,
  getCurrentUser,
  registerAdmin
};