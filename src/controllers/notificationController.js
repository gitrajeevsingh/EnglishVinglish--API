// controllers/notificationController.js
const Notification = require('../models/Notification');

exports.getNotifications = async (query = {}) => {
  console.log('Fetching Notifications with Query:', query);
  return Notification.find(query);
};

exports.markNotificationAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;
    const userId = req.user.id;

    console.log('Marking Notification as Read:', {
      notificationId,
      userId
    });

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      console.warn('Notification not found:', { notificationId, userId });
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ 
      message: 'Failed to mark notification as read', 
      error: error.message 
    });
  }
};

// Utility function to create notifications
exports.createNotification = async (userId, title, message, type = 'info', relatedResource = null) => {
  try {
    console.log('Creating Notification:', {
      userId,
      title,
      type,
      relatedResource
    });

    const notification = new Notification({
      user: userId,
      title,
      message,
      type,
      isRead: false,
      relatedResource
    });

    await notification.save();
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
    return null;
  }
};