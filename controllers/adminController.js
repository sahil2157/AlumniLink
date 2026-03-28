const User = require('../models/User');
const Job = require('../models/Job');
const Application = require('../models/Application');

// Get dashboard stats
const getDashboardStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const pendingUsers = await User.countDocuments({ isApproved: false });
    
    // Get internship and freelance counts
    const totalInternships = await Job.countDocuments({ type: 'Internship' });
    const totalFreelanceJobs = await Job.countDocuments({ type: 'Freelance' });
    const totalJobs = await Job.countDocuments();
    
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } }
    ]);

    const recentUsers = await User.find({ isApproved: false })
      .select('name email role createdAt graduationYear branch')
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      stats: {
        totalUsers,
        pendingUsers,
        totalJobs,
        totalInternships,
        totalFreelanceJobs,
        activeConnections: 0, // Placeholder
        completedProjects: 0, // Placeholder
        averagePlatformRating: 0 // Placeholder
      },
      usersByRole,
      recentUsers
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get pending users for verification
const getPendingUsers = async (req, res) => {
  try {
    const pendingUsers = await User.find({ isApproved: false })
      .select('name email role graduationYear branch createdAt bio skills phone')
      .sort({ createdAt: -1 });

    res.json(pendingUsers);
  } catch (error) {
    console.error('Get pending users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Approve/reject user
const updateUserApproval = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isApproved, reason } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { isApproved },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: `User ${isApproved ? 'approved' : 'rejected'} successfully`,
      user
    });
  } catch (error) {
    console.error('Update user approval error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all users
const getAllUsers = async (req, res) => {
  try {
    const { role, approved, search } = req.query;
    let query = {};

    if (role) query.role = role;
    if (approved !== undefined) query.isApproved = approved === 'true';
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });

    res.json(users);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't allow deleting other admins
    if (user.role === 'admin' && user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Cannot delete other admin users' });
    }

    // Delete related data
    if (user.role === 'alumni') {
      await Job.deleteMany({ postedBy: userId });
    }
    await Application.deleteMany({ applicant: userId });

    await User.findByIdAndDelete(userId);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getDashboardStats,
  getPendingUsers,
  updateUserApproval,
  getAllUsers,
  deleteUser
};