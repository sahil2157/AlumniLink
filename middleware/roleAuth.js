const roleAuth = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Access denied. Authentication required.' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Access denied. Insufficient permissions.' });
    }

    // Check if user is approved (except for admin)
    if (req.user.role !== 'admin' && !req.user.isApproved) {
      return res.status(403).json({ message: 'Access denied. Account not approved yet.' });
    }

    next();
  };
};

module.exports = roleAuth;