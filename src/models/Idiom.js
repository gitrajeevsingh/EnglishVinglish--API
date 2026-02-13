// models/Idiom.js
const mongoose = require('mongoose');

const IdiomSchema = new mongoose.Schema({
  phrase: { 
    type: String, 
    required: true, 
    unique: true 
  },
  meaning: { 
    type: String, 
    required: true 
  },
  category: { 
    type: String, 
    enum: ['casual', 'business', 'academic'], 
    required: true 
  },
  difficulty: { 
    type: String, 
    enum: ['beginner', 'intermediate', 'advanced'], 
    required: true 
  },
  type: { 
    type: String, 
    enum: ['casual', 'business'], 
    required: true 
  },
  origin: String,
  examples: [String],
  related: [String],
  synonyms: [String],
  phonetics: String,
  isPremium: { 
    type: Boolean, 
    default: false 
  },
  featured: {
    type: Boolean,
    default: false
  },
  lastFeatured: Date,
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  updatedAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Add a pre-save hook to update the updatedAt field
IdiomSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('Idiom', IdiomSchema, 'idioms');