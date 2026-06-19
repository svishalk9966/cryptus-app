const jwt  = require('jsonwebtoken');
const User = require('../models/User');

exports.protect = async (req, res, next) => {
    let token;
    if (req.headers.authorization?.startsWith('Bearer '))
        token = req.headers.authorization.split(' ')[1];

    if (!token)
        return res.status(401).json({ success: false, message: 'Not authorized, no token' });

    try {
        // Decode token to get user ID (role in token is only used for reference;
        // we always fetch fresh role from DB to prevent stale-token role issues)
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Always fetch from DB — this ensures role/status changes take effect immediately
        req.user = await User.findById(decoded.id).select('-password');

        if (!req.user)
            return res.status(401).json({ success: false, message: 'User not found — account may have been deleted' });

        // Admin is always allowed through regardless of status
        if (req.user.role !== 'Admin') {
            if (req.user.status !== 'active')
                return res.status(403).json({
                    success: false,
                    message: req.user.status === 'pending'
                        ? 'Account pending admin approval'
                        : 'Account not active. Contact admin.',
                    status: req.user.status,
                });
            if (!req.user.isEnabled)
                return res.status(403).json({
                    success: false,
                    message: 'Account has been disabled. Contact admin.',
                    status: 'disabled',
                });
        }

        next();
    } catch (err) {
        // jwt.verify throws JsonWebTokenError or TokenExpiredError
        const msg = err.name === 'TokenExpiredError'
            ? 'Session expired. Please log in again.'
            : 'Invalid token. Please log in again.';
        return res.status(401).json({ success: false, message: msg });
    }
};

exports.verifyAdmin = (req, res, next) => {
    // req.user is set by protect() above — role is always fresh from DB
    if (req.user?.role !== 'Admin')
        return res.status(403).json({
            success: false,
            message: `Access denied. Admin role required. Your role: ${req.user?.role || 'unknown'}`,
        });
    next();
};

exports.authorizeRoles = (...roles) => (req, res, next) => {
    if (!roles.includes(req.user?.role))
        return res.status(403).json({
            success: false,
            message: `Access denied. Required: ${roles.join(' or ')}. Your role: ${req.user?.role || 'unknown'}`,
        });
    next();
};
