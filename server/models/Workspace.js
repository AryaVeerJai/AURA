const mongoose = require('mongoose');

const workspaceSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Workspace name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  description: { type: String, maxlength: 500 },
  icon: { type: String, default: '🚀' },
  color: { type: String, default: '#7F77DD' },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  members: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    role: { type: String, enum: ['admin', 'editor', 'viewer'], default: 'editor' },
    joinedAt: { type: Date, default: Date.now },
  }],
  inviteCode: {
    type: String,
    unique: true,
    sparse: true,
  },
  isPersonal: { type: Boolean, default: false },
}, { timestamps: true });

// Generate invite code
workspaceSchema.methods.generateInviteCode = function () {
  this.inviteCode = Math.random().toString(36).substring(2, 10).toUpperCase();
};

workspaceSchema.index({ owner: 1 });
workspaceSchema.index({ inviteCode: 1 });

module.exports = mongoose.model('Workspace', workspaceSchema);
