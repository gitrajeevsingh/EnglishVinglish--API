const express = require('express');
const router = express.Router();
const { updateUserProfile } = require('../controllers/userController');
const { authMiddleware } = require('../middleware/authMiddleware');
const jwt = require('jsonwebtoken');

/**
 * @route   PUT /api/user/profile
 * @desc    Update user profile
 * @access  Private
 */
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    // Get user ID from authenticated request
    const userId = req.user.id;
    
    // Update profile
    const updatedUser = await updateUserProfile(userId, req.body);
    
    // Refresh token with updated user information
    const token = jwt.sign(
      { 
        id: updatedUser._id, 
        username: updatedUser.username, 
        email: updatedUser.email,
        role: updatedUser.role 
      }, 
      process.env.JWT_SECRET, 
      { expiresIn: '1h' }
    );
    
    res.json({
      ...updatedUser,
      token  // Include new token in response
    });
  } catch (error) {
    console.error('Profile update error:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({ 
        message: 'Invalid profile data', 
        errors: error.errors 
      });
    }
    
    res.status(500).json({ 
      message: 'Server error updating profile', 
      error: error.message 
    });
  }
});

module.exports = router;