const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Helper function to generate tokens
const generateTokens = (user) => {
    const accessToken = jwt.sign(
        { id: user._id, role: user.role }, 
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
    );

    const refreshToken = jwt.sign(
        { id: user._id, type: 'refresh' }, 
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: '7d' }
    );

    return { accessToken, refreshToken };
};

exports.registerUser = async (req, res) => {
    try {
        // console.log("Register User API hit!"); // Debugging log
        // console.log("Request Body:", req.body);

        // Validation check
        if (!req.body.username || !req.body.email || !req.body.password) {
            return res.status(400).json({ message: "Missing required fields" });
        }
        const { username, email, password, role } = req.body;

        // Check if user already exists
        let user = await User.findOne({ email });
        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create new user
        user = new User({
            username,
            email,
            password: hashedPassword,
            role: role || 'user' // Default to 'user' if no role specified
        });

        await user.save();

        // Generate tokens
        const { accessToken, refreshToken } = generateTokens(user);

        res.status(201).json({ 
            token: accessToken, 
            refreshToken,
            user: { 
                id: user._id, 
                username: user.username, 
                email: user.email,
                role: user.role 
            } 
        });
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.refreshToken = async (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({ message: 'Refresh token is required' });
    }

    try {
        // Verify the refresh token
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);

        // Find the user
        const user = await User.findById(decoded.id);
        
        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        // Generate new tokens
        const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens(user);

        res.json({ 
            token: newAccessToken,
            refreshToken: newRefreshToken,
            user: { 
                id: user._id, 
                username: user.username, 
                email: user.email,
                role: user.role 
            }
        });
    } catch (error) {
        console.error('Token Refresh Error:', error);
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                message: 'Refresh token expired', 
                error: 'Please log in again' 
            });
        }

        res.status(401).json({ 
            message: 'Invalid refresh token', 
            error: 'Please log in again' 
        });
    }
};

exports.loginUser = async (req, res) => {
    try {
        // Extensive logging of the entire request
        console.log('Full Login Request Details:', {
            body: req.body,
            headers: req.headers,
            query: req.query,
            params: req.params,
            rawBody: req.rawBody,
            bodyString: JSON.stringify(req.body)
        });

        // Log detailed type information
        console.log('Request Body Type Information:', {
            bodyType: typeof req.body,
            bodyKeys: Object.keys(req.body),
            emailType: typeof req.body.email,
            passwordType: typeof req.body.password
        });

        // Destructure with additional logging
        const { email, password } = req.body;
        console.log('Extracted Credentials:', { 
            email: email || 'NO EMAIL PROVIDED', 
            emailType: typeof email,
            passwordProvided: !!password,
            passwordType: typeof password
        });

        // Validate input with detailed checks
        if (!email || typeof email !== 'string') {
            console.warn('Invalid or missing email', { 
                email, 
                emailType: typeof email 
            });
            return res.status(400).json({ 
                message: 'Invalid credentials',
                errors: { 
                    email: 'Email is required and must be a string' 
                },
                debugInfo: {
                    emailValue: email,
                    emailType: typeof email
                }
            });
        }

        if (!password || typeof password !== 'string') {
            console.warn('Invalid or missing password', { 
                password, 
                passwordType: typeof password 
            });
            return res.status(400).json({ 
                message: 'Invalid credentials',
                errors: { 
                    password: 'Password is required and must be a string' 
                },
                debugInfo: {
                    passwordValue: password,
                    passwordType: typeof password
                }
            });
        }

        // Trim and validate email format
        const trimmedEmail = email.trim().toLowerCase();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            console.warn('Invalid email format', { email: trimmedEmail });
            return res.status(400).json({ 
                message: 'Invalid credentials',
                errors: { 
                    email: 'Invalid email format' 
                }
            });
        }

        // Check if user exists
        const user = await User.findOne({ email: trimmedEmail });
        if (!user) {
            console.warn(`Login attempt for non-existent email: ${trimmedEmail}`);
            return res.status(400).json({ 
                message: 'Invalid credentials',
                errors: { 
                    email: 'No user found with this email' 
                }
            });
        }

        // Check password
        let isMatch;
        try {
            isMatch = await bcrypt.compare(password, user.password);
        } catch (compareError) {
            console.error('Password comparison error:', compareError);
            return res.status(500).json({ 
                message: 'Internal server error during authentication' 
            });
        }

        if (!isMatch) {
            console.warn(`Invalid password attempt for email: ${trimmedEmail}`);
            return res.status(400).json({ 
                message: 'Invalid credentials',
                errors: { 
                    password: 'Incorrect password' 
                }
            });
        }

        // Generate tokens
        const { accessToken, refreshToken } = generateTokens(user);

        res.json({ 
            token: accessToken, 
            refreshToken,
            user: { 
                id: user._id, 
                username: user.username, 
                email: user.email,
                role: user.role 
            } 
        });
    } catch (error) {
        console.error('Login Error:', {
            message: error.message,
            stack: error.stack,
            name: error.name
        });
        res.status(500).json({ 
            message: 'Unexpected server error', 
            error: 'An unexpected error occurred during login' 
        });
    }
};

exports.getUserProfile = async (req, res) => {
    try {
        // Retrieve user ID from authenticated request
        const userId = req.user.id;

        // Find user by ID, excluding sensitive information
        const user = await User.findById(userId).select('-password');

        if (!user) {
            return res.status(404).json({ 
                message: 'User not found' 
            });
        }

        res.json({
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
            fullName: user.fullName || '',
            avatar: user.avatar || '',
            bio: user.bio || '',
            languageLevel: user.languageLevel || ''
        });
    } catch (error) {
        console.error('Get Profile Error:', {
            message: error.message,
            stack: error.stack
        });
        res.status(500).json({ 
            message: 'Server error retrieving profile', 
            error: error.message 
        });
    }
};

exports.updateUserProfile = async (req, res) => {
    try {
        const { username, email } = req.body;

        const user = await User.findByIdAndUpdate(
            req.user.id,
            { username, email },
            { new: true, runValidators: true }
        ).select('-password');

        res.json(user);
    } catch (error) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

exports.getCurrentUser = async (req, res) => {
    try {
        // Find the user by ID from the token, excluding password and sensitive fields
        const user = await User.findById(req.user.id).select('-password -__v');
        
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Convert Mongoose document to plain JavaScript object
        const userObject = user.toObject();

        // Remove any remaining sensitive fields
        delete userObject.password;

        // Return comprehensive user details
        res.json({
            ...userObject,
            id: user._id,
            fullName: userObject.fullName || userObject.username,
            languageLevel: userObject.languageLevel || 'Beginner',
            preferredLanguage: userObject.preferredLanguage || 'en',
            dailyGoal: userObject.dailyGoal || 10,
            profilePicture: userObject.profilePicture || '',
            bio: userObject.bio || '',
        });
    } catch (error) {
        console.error('Error in getCurrentUser:', error);
        res.status(500).json({ 
            message: 'Server error retrieving user details', 
            error: error.message 
        });
    }
};