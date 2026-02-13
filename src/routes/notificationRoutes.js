// routes/notificationRoutes.js
const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { 
  markNotificationAsRead,
  createNotification
} = require('../controllers/notificationController');
const { authMiddleware } = require('../middleware/authMiddleware');

// Logging middleware for all notification routes
router.use((req, res, next) => {
  console.log('Notification Route Hit:', {
    method: req.method,
    path: req.path,
    query: req.query,
    headers: req.headers,
    user: req.user ? req.user.id : 'No user authenticated'
  });
  next();
});

// Enhanced logging and error handling
router.use((err, req, res, next) => {
  console.error('Notification Route Error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  res.status(500).json({
    message: 'Internal server error in notification routes',
    error: err.message
  });
});

// Get all notifications for a user
router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { unread } = req.query;

    console.log('Notification Query:', {
      userId,
      unreadFilter: unread
    });

    let query = { user: userId };
    if (unread === 'true') {
      query.isRead = false;
    }

    const notifications = await Notification.find(query)
      .sort({ createdAt: -1 })
      .limit(50);
    
    console.log('Notifications Found:', {
      count: notifications.length,
      query
    });
    
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ 
      message: 'Failed to fetch notifications', 
      error: error.message,
      stack: error.stack
    });
  }
});

// Mark a specific notification as read
router.put('/:notificationId/read', authMiddleware, markNotificationAsRead);

// Optional: Create a test notification route for debugging
router.post('/test', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const { title, message, type } = req.body;

    const notification = await createNotification(
      userId, 
      title || 'Test Notification', 
      message || 'This is a test notification', 
      type || 'info'
    );

    if (!notification) {
      return res.status(500).json({ message: 'Failed to create notification' });
    }

    res.status(201).json(notification);
  } catch (error) {
    console.error('Error creating test notification:', error);
    res.status(500).json({ 
      message: 'Failed to create test notification', 
      error: error.message 
    });
  }
});

// Fallback route handler
router.use((req, res, next) => {
  console.warn('Unhandled Notification Route:', {
    method: req.method,
    path: req.path,
    headers: req.headers
  });
  res.status(404).json({
    message: 'Notification route not found',
    details: {
      method: req.method,
      path: req.path
    }
  });
});

module.exports = router;