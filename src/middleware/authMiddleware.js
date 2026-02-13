const jwt = require('jsonwebtoken');

// Basic authentication middleware
module.exports.authMiddleware = (req, res, next) => {
    // Get token from header
    const authHeader = req.header('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    // Check if no token
    if (!token) {
        console.warn('No token provided', {
            path: req.path,
            method: req.method
        });
        return res.status(401).json({
            message: 'No token, authorization denied',
            details: 'Authorization header is missing or invalid'
        });
    }

    try {
        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Add user from payload
        req.user = decoded;
        next();
    } catch (error) {
        console.error('Token Verification Error:', {
            message: error.message,
            name: error.name,
            path: req.path
        });

        // Different error handling based on token error type
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                message: 'Token expired',
                error: 'Please log in again'
            });
        }

        res.status(401).json({
            message: 'Token is not valid',
            error: error.message
        });
    }
};

// Role-based authorization middleware
module.exports.authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        console.log('Role Authorization Check:', {
            allowedRoles,
            userRole: req.user?.role
        });

        // First, ensure the user is authenticated
        authMiddleware(req, res, () => {
            // Check if user's role is in the allowed roles
            if (!allowedRoles.includes(req.user.role)) {
                console.warn('Access Denied:', {
                    userRole: req.user.role,
                    allowedRoles
                });

                return res.status(403).json({
                    message: 'Access denied. Insufficient permissions.',
                    details: {
                        userRole: req.user.role,
                        requiredRoles: allowedRoles
                    }
                });
            }
            next();
        });
    };
};