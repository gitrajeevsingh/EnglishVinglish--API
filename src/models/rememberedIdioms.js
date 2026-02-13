const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserRememberedIdiomSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  idiomId: {
    type: Schema.Types.ObjectId,
    ref: 'Idiom',
    required: true,
  },
  remembered: {
    type: Boolean,
    default: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

UserRememberedIdiomSchema.index({ userId: 1, idiomId: 1 }, { unique: true });

module.exports = mongoose.model('UserRememberedIdioms', UserRememberedIdiomSchema);
