const User = require('../models/User');

/**
 * Update user profile
 * @param {string} userId - ID of the user to update
 * @param {Object} updateData - Data to update in the user profile
 * @returns {Promise<Object>} Updated user object
 */
const updateUserProfile = async (userId, updateData) => {
  try {
    // Validate input data
    const allowedFields = ['fullName', 'avatar', 'bio', 'languageLevel'];
    const filteredData = {};
    
    // Only allow specific fields to be updated
    allowedFields.forEach(field => {
      if (updateData[field] !== undefined) {
        filteredData[field] = updateData[field];
      }
    });

    // Find user and update
    const updatedUser = await User.findByIdAndUpdate(
      userId, 
      { $set: filteredData }, 
      { 
        new: true,  // Return the updated document
        runValidators: true  // Run model validations
      }
    );

    if (!updatedUser) {
      throw new Error('User not found');
    }

    // Remove sensitive information before returning
    const userResponse = updatedUser.toObject();
    delete userResponse.password;

    return userResponse;
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw error;
  }
};

module.exports = {
  updateUserProfile
};