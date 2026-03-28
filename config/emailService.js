const nodemailer = require('nodemailer');

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Verify transporter
transporter.verify((error, success) => {
  if (error) {
    console.error('Email transporter error:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Send approval notification email
const sendApprovalEmail = async (user) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: user.email,
    subject: 'Your Campus Bridge Account Has Been Approved!',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Campus Bridge!</h1>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>Great news! Your Campus Bridge account has been approved by our admin team.</p>
            
            <p><strong>Account Details:</strong></p>
            <ul>
              <li>Email: ${user.email}</li>
              <li>Role: ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</li>
              <li>Branch: ${user.branch || 'N/A'}</li>
              <li>Graduation Year: ${user.graduationYear || 'N/A'}</li>
            </ul>
            
            <p>You can now access all features of Campus Bridge:</p>
            <ul>
              ${user.role === 'student' ? `
                <li>Browse internships and freelance opportunities</li>
                <li>Apply for jobs from verified alumni</li>
                <li>Build your professional profile</li>
                <li>Connect with employers</li>
              ` : `
                <li>Post internship and freelance opportunities</li>
                <li>Find talented students from APSIT</li>
                <li>Review applications and hire students</li>
                <li>Build connections with your alma mater</li>
              `}
            </ul>
            
            <div style="text-align: center;">
              <a href="${process.env.FRONTEND_URL}/login" class="button">Login to Campus Bridge</a>
            </div>
          </div>
          <div class="footer">
            <p>This is an automated email from Campus Bridge. Please do not reply.</p>
            <p>&copy; 2025 Campus Bridge - APSIT. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Approval email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending approval email:', error);
    return { success: false, error: error.message };
  }
};

// Send rejection notification email
const sendRejectionEmail = async (user, reason = '') => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: user.email,
    subject: 'Campus Bridge Account Application Update',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #dc3545; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Campus Bridge Application Update</h1>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>Thank you for your interest in Campus Bridge.</p>
            
            <p>Unfortunately, we are unable to approve your account at this time.</p>
            
            ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
            
            <p>If you believe this is an error or have questions, please contact the Campus Bridge admin team at campusbridge@apsit.edu.in</p>
          </div>
          <div class="footer">
            <p>This is an automated email from Campus Bridge. Please do not reply.</p>
            <p>&copy; 2025 Campus Bridge - APSIT. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Rejection email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending rejection email:', error);
    return { success: false, error: error.message };
  }
};

// Send welcome email after registration
const sendWelcomeEmail = async (user) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: user.email,
    subject: 'Welcome to Campus Bridge - Account Pending Approval',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
          .status-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Welcome to Campus Bridge!</h1>
          </div>
          <div class="content">
            <h2>Hello ${user.name},</h2>
            <p>Thank you for registering with Campus Bridge - the exclusive platform connecting APSIT students and alumni!</p>
            
            <div class="status-box">
              <strong>Account Status: Pending Approval</strong>
              <p style="margin: 10px 0 0 0;">Your account is currently under review by our admin team. You'll receive an email notification once your account is approved.</p>
            </div>
            
            <p><strong>Your Registration Details:</strong></p>
            <ul>
              <li>Email: ${user.email}</li>
              <li>Role: ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}</li>
              <li>Branch: ${user.branch || 'N/A'}</li>
              <li>Graduation Year: ${user.graduationYear || 'N/A'}</li>
            </ul>
            
            <p><strong>What happens next?</strong></p>
            <ol>
              <li>Admin reviews your registration</li>
              <li>You receive approval notification via email</li>
              <li>Login and start using Campus Bridge!</li>
            </ol>
            
            <p>This usually takes 24-48 hours. Thank you for your patience!</p>
          </div>
          <div class="footer">
            <p>This is an automated email from Campus Bridge. Please do not reply.</p>
            <p>&copy; 2025 Campus Bridge - APSIT. All rights reserved.</p>
          </div>
        </div>
      </body>
      </html>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Welcome email sent:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendApprovalEmail,
  sendRejectionEmail,
  sendWelcomeEmail
};