const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure directory exists
const ensureDirectoryExists = (directory) => {
    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
    }
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        let uploadPath = 'uploads/';
        
        if (file.fieldname === 'resume') {
            uploadPath = 'uploads/resumes/';
        } else if (file.fieldname === 'profilePicture' || file.fieldname === 'companyLogo') {
            uploadPath = 'uploads/profiles/';
        }
        
        ensureDirectoryExists(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const fileFilter = (req, file, cb) => {
    console.log('FileFilter - Processing:', {
        fieldname: file.fieldname,
        mimetype: file.mimetype,
        originalname: file.originalname
    });

    const isImage = file.mimetype.startsWith('image/');
    const isPdf = file.mimetype === 'application/pdf';

    // 1. Handle 'resume' (PDF only)
    if (file.fieldname === 'resume') {
        if (isPdf) {
            return cb(null, true);
        }
        return cb(new Error('Only PDF files are allowed for resume'), false);
    }
    
    // 2. Handle 'profilePicture' or 'companyLogo' (Images only)
    if (file.fieldname === 'profilePicture' || file.fieldname === 'companyLogo') {
        if (isImage) {
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            if (allowedTypes.includes(file.mimetype)) {
                return cb(null, true);
            }
            return cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed'), false);
        }
        return cb(new Error('Only image files are allowed'), false);
    }
    
    // 3. Reject file uploads for ANY other field name.
    // This catches unexpected files that might be mistakenly uploaded under a text field's name.
    console.log(`Rejecting file for unexpected field name: ${file.fieldname}`);
    return cb(new Error(`Unexpected file field: ${file.fieldname}. File rejected.`), false);
    
    /* NOTE: The previous error was likely occurring because a non-file field was hitting 
    the fileFilter. When using upload.any(), multer passes ALL fields to the filter.
    If you were using Multer as an independent middleware to parse text fields, 
    you would need logic like:
    if (!file.mimetype) { return cb(null, true); } // Accept non-files
    
    However, since your controller is structured to rely on file types, 
    the strict validation above is the correct fix for ensuring only correct files 
    are processed for known file fields. The error likely implies a client-side 
    issue where a non-file is being treated as a file or you are using `upload.any()`
    which is strict about its definition of files in the presence of `fileFilter`.
    */
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    }
});

module.exports = upload;