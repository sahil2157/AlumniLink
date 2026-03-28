const User = require('../models/User');
const path = require('path');
const fs = require('fs').promises;

// Function to fix path structure for client consumption
const fixPath = (p) => {
    if (!p) return p;
    let fixed = p.replace(/\\/g, '/');
    if (!fixed.startsWith('uploads/')) {
        fixed = `uploads/${fixed}`;
    }
    return fixed;
};

// NEW HELPER: Function to safely parse date fields
const parseDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    // Return null if date is invalid (e.g., trying to parse non-date string)
    return isNaN(date.getTime()) ? null : date;
}

// Get user profile
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .select('-password')
            .populate('ratings.rater', 'name');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const userObj = user.toObject();

        userObj.profilePicture = fixPath(userObj.profilePicture);
        userObj.resume = fixPath(userObj.resume);
        userObj.companyLogo = fixPath(userObj.companyLogo);

        res.json(userObj);
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Update user profile (Enhanced to handle multipart/form-data with JSON strings)
const updateProfile = async (req, res) => {
    console.log('=== updateProfile Controller ===');
    // NOTE: req.user.id is often safer than req.user._id in controllers
    console.log('User ID:', req.user?.id);
    console.log('Body:', req.body);
    console.log('Files:', req.files);
    console.log('==============================');

    try {
        const updates = { ...req.body };
        const userId = req.user.id;

        // Handle file uploads
        if (req.files) {
            if (req.files.resume && req.files.resume[0]) {
                updates.resume = req.files.resume[0].path.replace(/\\/g, '/');
                console.log('Resume uploaded:', updates.resume);
            }
            if (req.files.profilePicture && req.files.profilePicture[0]) {
                updates.profilePicture = req.files.profilePicture[0].path.replace(/\\/g, '/');
                console.log('Profile picture uploaded:', updates.profilePicture);
            }
            if (req.files.companyLogo && req.files.companyLogo[0]) {
                updates.companyLogo = req.files.companyLogo[0].path.replace(/\\/g, '/');
                console.log('Company logo uploaded:', updates.companyLogo);
            }
        }

        // Handle skills array conversion (common for multipart text fields)
        if (updates.skills && typeof updates.skills === 'string') {
            updates.skills = updates.skills
                .split(',')
                .map(skill => skill.trim())
                .filter(skill => skill.length > 0);
        }
        
        // Handle nested arrays/objects (education, certificates, experience, etc.) 
        // which come as JSON strings inside a multipart request body.
        ['education', 'certificates', 'achievements', 'languages', 'experience'].forEach(field => {
            if (req.body[field]) {
                try {
                    let parsedData = typeof req.body[field] === 'string' 
                        ? JSON.parse(req.body[field]) 
                        : req.body[field];

                    // Safely parse date fields for Education, Certificates, Achievements, and Experience
                    if (field === 'education') {
                         parsedData = parsedData.map(edu => ({
                            ...edu,
                            startDate: parseDate(edu.startDate),
                            endDate: parseDate(edu.endDate),
                        }));
                    } else if (field === 'certificates') {
                        parsedData = parsedData.map(cert => ({
                            ...cert,
                            issueDate: parseDate(cert.issueDate),
                            expirationDate: parseDate(cert.expirationDate),
                        }));
                    } else if (field === 'achievements') {
                         parsedData = parsedData.map(ach => ({
                            ...ach,
                            date: parseDate(ach.date),
                        }));
                    } else if (field === 'experience') { // FIX: Added experience handling
                        parsedData = parsedData.map(exp => ({
                            ...exp,
                            // Convert string date to Date object, allowing null if empty
                            startDate: parseDate(exp.startDate),
                            endDate: parseDate(exp.endDate),
                            // Ensure skills that were a comma-separated string on the frontend
                            // get converted to an array, if they are still a string here.
                            skills: typeof exp.skills === 'string' 
                                ? exp.skills.split(',').map(s => s.trim()).filter(s => s.length > 0)
                                : exp.skills
                        }));
                    }
                    
                    updates[field] = parsedData;
                } catch (error) {
                    console.error(`Error parsing or cleaning ${field}:`, error);
                    // Throw a 400 response for bad client data format
                    throw new Error(`Invalid data format for ${field}: ${error.message}`);
                }
            }
        });

        console.log('Final updates object:', updates);

        // Update user in database using $set to replace the whole fields (e.g., education array)
        const user = await User.findByIdAndUpdate(
            userId,
            // $set is crucial for overwriting arrays/objects correctly in Mongoose
            { $set: updates },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Prepare response object with fixed paths
        const userObj = user.toObject();
        userObj.profilePicture = fixPath(userObj.profilePicture);
        userObj.resume = fixPath(userObj.resume);
        userObj.companyLogo = fixPath(userObj.companyLogo);

        console.log('User updated successfully');
        res.json({
            message: 'Profile updated successfully',
            user: userObj
        });
    } catch (error) {
        console.error('=== Update Profile Error ===');
        console.error('Error:', error);
        console.error('Stack:', error.stack);
        console.error('==========================');
        
        if (error.name === 'ValidationError') {
            const errors = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({ 
                message: `Validation error: ${errors.join(', ')}`,
                errors: errors
            });
        }
        
        res.status(500).json({ 
            message: error.message || 'Error updating profile',
            error: 'SERVER_ERROR'
        });
    }
};


// Get all students (for alumni to view)
const getStudents = async (req, res) => {
// ... existing getStudents function ...
    try {
        const students = await User.find({ 
            role: 'student', 
            isApproved: true 
        })
        .select('-password')
        .sort({ averageRating: -1 });

        res.json(students);
    } catch (error) {
        console.error('Get students error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Get available freelancers for alumni
const getFreelancers = async (req, res) => {
// ... existing getFreelancers function ...
    try {
        const { search, skills, rating, branch, graduationYear, sortBy = 'rating' } = req.query;
        let query = { role: 'student', isApproved: true };

        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { bio: { $regex: search, $options: 'i' } },
                { branch: { $regex: search, $options: 'i' } }
            ];
        }

        if (skills) {
            const skillsArray = skills.split(',').map(s => s.trim());
            query.skills = { $in: skillsArray };
        }

        if (branch) {
            query.branch = branch;
        }

        if (graduationYear) {
            query.graduationYear = parseInt(graduationYear);
        }

        if (rating) {
            query.averageRating = { $gte: parseFloat(rating) };
        }

        let sortOptions = { averageRating: -1 };
        if (sortBy === 'experience' || sortBy === 'recent') {
            sortOptions = { updatedAt: -1 };
        }

        const freelancers = await User.find(query)
            .select('-password')
            .populate('ratings.rater', 'name')
            .sort(sortOptions)
            .limit(100);

        const enhancedFreelancers = freelancers.map(freelancer => {
            const freelancerObj = freelancer.toObject();
            freelancerObj.profilePicture = fixPath(freelancerObj.profilePicture);
            freelancerObj.resume = fixPath(freelancerObj.resume);
            freelancerObj.completedProjects = freelancerObj.experience 
                ? freelancerObj.experience.filter(exp => exp.type === 'Freelance').length 
                : 0;
            return freelancerObj;
        });

        res.json(enhancedFreelancers);
    } catch (error) {
        console.error('Get freelancers error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

// Rate a user
const rateUser = async (req, res) => {
// ... existing rateUser function ...
    try {
        const { userId } = req.params;
        const { rating, comment } = req.body;
        const raterId = req.user._id;

        if (rating < 1 || rating > 5) {
            return res.status(400).json({ message: 'Rating must be between 1 and 5' });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const existingRatingIndex = user.ratings.findIndex(
            r => r.rater.toString() === raterId.toString()
        );

        if (existingRatingIndex > -1) {
            user.ratings[existingRatingIndex] = { rater: raterId, rating, comment, createdAt: new Date() };
        } else {
            user.ratings.push({ rater: raterId, rating, comment });
        }

        user.calculateAverageRating();
        await user.save();

        res.json({ message: 'Rating submitted successfully', averageRating: user.averageRating });
    } catch (error) {
        console.error('Rate user error:', error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    getStudents,
    rateUser,
    getFreelancers
};