const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const PRESENCE_COLORS = ['#7F77DD', '#1D9E75', '#D85A30', '#D4537E', '#378ADD', '#BA7517'];

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
  },
  password: {
    type: String,
    minlength: [6, 'Password must be at least 6 characters'],
    select: false,
  },
  avatar: {
    type: String,
    default: null,
  },
  presenceColor: {
    type: String,
    default: () => PRESENCE_COLORS[Math.floor(Math.random() * PRESENCE_COLORS.length)],
  },
  bio: { type: String, maxlength: 200 },
  timezone: { type: String, default: 'UTC' },
  aiMemory: [{
    role: { type: String, enum: ['user', 'assistant'] },
    content: String,
    timestamp: { type: Date, default: Date.now },
  }],
  workspaces: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
  }],
  settings: {
    theme: { type: String, default: 'system' },
    notifications: { type: Boolean, default: true },
    dailyBriefing: { type: Boolean, default: true },
  },
}, { timestamps: true });

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Keep AI memory to last 20 messages
userSchema.methods.addToMemory = function (role, content) {
  this.aiMemory.push({ role, content });
  if (this.aiMemory.length > 20) {
    this.aiMemory = this.aiMemory.slice(-20);
  }
};

module.exports = mongoose.model('User', userSchema);
