const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  // Authentication Details
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'moderator'],
    default: 'user'
  },

  // Profile Information
  fullName: {
    type: String,
    trim: true,
    maxlength: 50
  },
  avatar: {
    type: String,
    default: '/default-avatar.png'
  },
  bio: {
    type: String,
    maxlength: 500
  },
  languageLevel: {
    type: String,
    enum: ['Beginner', 'Intermediate', 'Advanced'],
    default: 'Beginner'
  },
  preferredLanguage: {
    type: String,
    default: 'en'
  },

  // Learning Activity
  savedWords: [{
    type: String,
    trim: true
  }],
  savedIdioms: [{
    type: String,
    trim: true
  }],
  recentSearches: [{
    type: String,
    trim: true
  }],
  learningStreak: {
    type: Number,
    default: 0,
    min: 0
  },
  dailyGoal: {
    type: Number,
    default: 10,
    min: 1,
    max: 100
  },
  totalWordsLearned: {
    type: Number,
    default: 0,
    min: 0
  },
  totalIdiomsLearned: {
    type: Number,
    default: 0,
    min: 0
  },
  completedQuizzes: {
    type: Number,
    default: 0,
    min: 0
  },

  // App Preferences
  theme: {
    type: String,
    enum: ['light', 'dark'],
    default: 'light'
  },
  notifications: {
    email: {
      type: Boolean,
      default: true
    },
    push: {
      type: Boolean,
      default: false
    }
  },

  // AI Usage Tracking
  aiCorrectionsUsed: {
    type: Number,
    default: 0,
    min: 0
  },
  aiSuggestionsUsed: {
    type: Number,
    default: 0,
    min: 0
  },

  // Security & System
  isVerified: {
    type: Boolean,
    default: false
  },
  loginMethod: {
    type: String,
    enum: ['local', 'google', 'github'],
    default: 'local'
  },
  subscriptionPlan: {
    type: String,
    enum: ['free', 'pro', 'lifetime'],
    default: 'free'
  },
  points: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Password hashing middleware
UserSchema.pre('save', async function(next) {
  // Only hash the password if it has been modified (or is new)
  if (!this.isModified('password')) return next();

  try {
    // Generate a salt
    const salt = await bcrypt.genSalt(10);
    
    // Hash the password along with the salt
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to check password validity
UserSchema.methods.isValidPassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Virtual for user's progress percentage
UserSchema.virtual('learningProgress').get(function() {
  const totalLearned = this.totalWordsLearned + this.totalIdiomsLearned;
  // Assuming a goal of 1000 total words/idioms
  return Math.min((totalLearned / 1000) * 100, 100);
});

const User = mongoose.model('User', UserSchema);

module.exports = User;