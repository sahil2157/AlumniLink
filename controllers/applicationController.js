const Application = require('../models/Application');
const Job = require('../models/Job');
const mongoose = require('mongoose');

// Apply for job with restrictions (existing function)
const applyForJob = async (req, res) => {
  try {
    const { jobId, coverLetter, portfolio } = req.body;
    const applicantId = req.user._id;

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    // Check if already applied
    const existingApplication = await Application.findOne({
      job: jobId,
      applicant: applicantId
    });

    if (existingApplication) {
      return res.status(400).json({ message: 'You have already applied for this job' });
    }

    // INTERNSHIP RESTRICTION: Check if student has active internship
    if (job.type === 'Internship') {
      const activeInternshipApplication = await Application.findOne({
        applicant: applicantId,
        status: { $in: ['Accepted', 'In Progress'] }
      }).populate('job', 'type endDate status');

      if (activeInternshipApplication && activeInternshipApplication.job.type === 'Internship') {
        const endDate = new Date(activeInternshipApplication.job.endDate);
        const now = new Date();
        
        if (endDate > now && activeInternshipApplication.job.status !== 'Completed') {
          return res.status(400).json({ 
            message: `You cannot apply for another internship while you have an active internship running until ${endDate.toLocaleDateString()}`,
            activeInternship: {
              title: activeInternshipApplication.job.title,
              endDate: endDate
            }
          });
        }
      }
    }

    // Create application
    const application = new Application({
      job: jobId,
      applicant: applicantId,
      coverLetter,
      portfolio
    });

    await application.save();

    // Update job applications count
    await Job.findByIdAndUpdate(jobId, {
      $inc: { applicationsCount: 1 }
    });

    await application.populate('job', 'title type');
    await application.populate('applicant', 'name email');

    res.status(201).json({
      message: 'Application submitted successfully',
      application
    });
  } catch (error) {
    console.error('Apply for job error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get my applications (Student)
const getMyApplications = async (req, res) => {
  try {
    const { type } = req.query;
    
    const applications = await Application.find({ applicant: req.user._id })
      .populate({
        path: 'job',
        populate: {
          path: 'postedBy',
          select: 'name company'
        }
      })
      .sort({ createdAt: -1 });

    // Filter by job type if specified
    const filteredApplications = type 
      ? applications.filter(app => app.job && app.job.type === type)
      : applications;

    res.json(filteredApplications);
  } catch (error) {
    console.error('Get my applications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// NEW FUNCTION: Get applications stats for student dashboard
const getApplicationStats = async (req, res) => {
  try {
    const applicantId = req.user._id;
    console.log('Getting application stats for user:', applicantId);
    
    // Get all applications for this user
    const applications = await Application.find({ applicant: applicantId })
      .populate('job', 'type stipend');

    console.log(`Found ${applications.length} applications`);

    // Initialize stats structure
    const stats = {
      internship: {
        total: 0,
        pending: 0,
        accepted: 0,
        rejected: 0,
        inprogress: 0,
        completed: 0,
        totalEarnings: 0
      },
      freelance: {
        total: 0,
        pending: 0,
        accepted: 0,
        rejected: 0,
        inprogress: 0,
        completed: 0,
        totalEarnings: 0
      }
    };

    // Process each application
    applications.forEach(application => {
      if (!application.job) return; // Skip if job is deleted
      
      const jobType = application.job.type.toLowerCase();
      const status = application.status.toLowerCase().replace(' ', '');
      
      if (stats[jobType]) {
        stats[jobType].total++;
        
        // Map status variations
        if (status === 'pending') {
          stats[jobType].pending++;
        } else if (status === 'accepted') {
          stats[jobType].accepted++;
        } else if (status === 'rejected') {
          stats[jobType].rejected++;
        } else if (status === 'inprogress') {
          stats[jobType].inprogress++;
        } else if (status === 'completed') {
          stats[jobType].completed++;
          // Add to earnings if completed
          if (application.job.stipend) {
            stats[jobType].totalEarnings += application.job.stipend;
          }
        }
      }
    });

    console.log('Calculated stats:', stats);
    res.json(stats);
  } catch (error) {
    console.error('Get application stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get applications for a job (Alumni)
const getJobApplications = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    if (job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const applications = await Application.find({ job: jobId })
      .populate('applicant', 'name email skills bio profilePicture averageRating resume')
      .sort({ createdAt: -1 });

    res.json(applications);
  } catch (error) {
    console.error('Get job applications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update application status (Alumni)
const updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, feedback } = req.body;

    const application = await Application.findById(applicationId)
      .populate('job', 'postedBy type endDate');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    application.status = status;
    if (feedback) application.feedback = feedback;

    await application.save();

    // If accepted, update job with selected candidate
    if (status === 'Accepted') {
      await Job.findByIdAndUpdate(application.job._id, {
        selectedCandidate: application.applicant
      });
    }

    res.json({
      message: 'Application status updated successfully',
      application
    });
  } catch (error) {
    console.error('Update application status error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Rate application (Alumni)
const rateApplication = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { rating, feedback } = req.body;

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const application = await Application.findById(applicationId)
      .populate('job', 'postedBy')
      .populate('applicant');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.job.postedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    application.rating = rating;
    application.feedback = feedback;
    application.status = 'Completed';

    await application.save();

    res.json({
      message: 'Application rated successfully',
      application
    });
  } catch (error) {
    console.error('Rate application error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  applyForJob,
  getMyApplications,
  getApplicationStats, // Make sure this is included
  getJobApplications,
  updateApplicationStatus,
  rateApplication
};