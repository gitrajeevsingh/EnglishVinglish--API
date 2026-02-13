const express = require('express');
const passport = require('passport');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Google OAuth Route
router.get('/google', 
  passport.authenticate('google', { 
    scope: ['profile', 'email'] 
  })
);

router.get('/google/callback', 
  passport.authenticate('google', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=authentication_failed`,
    session: false 
  }),
  (req, res) => {
    try {
      if (!req.user) {
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=no_user`);
      }

      // Create JWT token
      const token = jwt.sign(
        { 
          id: req.user._id, 
          email: req.user.email, 
          role: req.user.role || 'user' 
        }, 
        process.env.JWT_SECRET, 
        { expiresIn: '1d' }
      );

      // Redirect to frontend with token
      res.redirect(`${process.env.FRONTEND_URL}/login?token=${token}`);
    } catch (error) {
      console.error('Google Callback Error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=${encodeURIComponent(error.message)}`);
    }
  }
);

// LinkedIn OAuth Route
router.get('/linkedin', 
  passport.authenticate('linkedin', { 
    scope: ['r_emailaddress', 'r_liteprofile'] 
  })
);

router.get('/linkedin/callback', 
  passport.authenticate('linkedin', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=authentication_failed`,
    session: false 
  }),
  (req, res) => {
    try {
      if (!req.user) {
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=no_user`);
      }

      // Create JWT token
      const token = jwt.sign(
        { 
          id: req.user._id, 
          email: req.user.email, 
          role: req.user.role || 'user' 
        }, 
        process.env.JWT_SECRET, 
        { expiresIn: '1d' }
      );

      // Redirect to frontend with token
      res.redirect(`${process.env.FRONTEND_URL}/login?token=${token}`);
    } catch (error) {
      console.error('LinkedIn Callback Error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=${encodeURIComponent(error.message)}`);
    }
  }
);

// Facebook OAuth Route
router.get('/facebook', 
  passport.authenticate('facebook', { 
    scope: ['email'] 
  })
);

router.get('/facebook/callback', 
  passport.authenticate('facebook', { 
    failureRedirect: `${process.env.FRONTEND_URL}/login?error=authentication_failed`,
    session: false 
  }),
  (req, res) => {
    try {
      if (!req.user) {
        return res.redirect(`${process.env.FRONTEND_URL}/login?error=no_user`);
      }

      // Create JWT token
      const token = jwt.sign(
        { 
          id: req.user._id, 
          email: req.user.email, 
          role: req.user.role || 'user' 
        }, 
        process.env.JWT_SECRET, 
        { expiresIn: '1d' }
      );

      // Redirect to frontend with token
      res.redirect(`${process.env.FRONTEND_URL}/login?token=${token}`);
    } catch (error) {
      console.error('Facebook Callback Error:', error);
      res.redirect(`${process.env.FRONTEND_URL}/login?error=${encodeURIComponent(error.message)}`);
    }
  }
);

module.exports = router;