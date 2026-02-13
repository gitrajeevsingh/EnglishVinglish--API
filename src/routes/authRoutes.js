const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { 
    registerUser, 
    loginUser, 
    getUserProfile, 
    updateUserProfile,
    getCurrentUser,
    refreshToken  
} = require('../controllers/authController');
const { 
    authMiddleware, 
    authorizeRoles 
} = require('../middleware/authMiddleware');

// Validation middleware
const validateRegistration = [
    body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters long'),
    body('email').trim().isEmail().withMessage('Invalid email address'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
];

const validateLogin = [
    body('email')
        .trim()
        .notEmpty().withMessage('Email is required')
        .isEmail().withMessage('Invalid email address'),
    body('password')
        .trim()
        .notEmpty().withMessage('Password is required')
        .isLength({ min: 1 }).withMessage('Password cannot be empty')
];

// Validation error handler
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        console.log('Validation Errors:', {
            requestBody: req.body,
            validationErrors: errors.array()
        });
        return res.status(400).json({ 
            message: 'Validation failed',
            errors: errors.array().map(error => ({
                field: error.path,
                message: error.msg
            }))
        });
    }
    next();
};

// Public routes
router.post('/register', validateRegistration, handleValidationErrors, registerUser);
router.post('/login', validateLogin, handleValidationErrors, loginUser);

// Protected routes
router.get('/profile', authMiddleware, getUserProfile);
router.get('/me', authMiddleware, getUserProfile);
router.put('/profile', authMiddleware, updateUserProfile);
router.get('/current-user', authMiddleware, getCurrentUser);

// Admin-only routes
router.get('/users', 
    authMiddleware, 
    authorizeRoles('admin', 'moderator'), 
    async (req, res) => {
        try {
            const users = await User.find().select('-password');
            res.json(users);
        } catch (error) {
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// Add new route for token refresh
router.post('/refresh-token', refreshToken);

module.exports = router;