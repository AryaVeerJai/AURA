const mongoose = require('mongoose');

const goalSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Goal title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: { type: String, maxlength: 1000 },
  category: {
    type: String,
    enum: ['health', 'career', 'learning', 'finance', 'relationships', 'creativity', 'other'],
    default: 'other',
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'paused', 'abandoned'],
    default: 'active',
  },
  targetDate: { type: Date },
  completedAt: { type: Date },
  progress: { type: Number, min: 0, max: 100, default: 0 },
  milestones: [{
    title: { type: String, required: true },
    completed: { type: Boolean, default: false },
    completedAt: Date,
    order: Number,
  }],
  color: { type: String, default: '#7F77DD' },
  icon: { type: String, default: '🎯' },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
  },
  linkedTasks: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task',
  }],
  linkedHabits: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Habit',
  }],
  aiInsight: { type: String },
}, { timestamps: true });

// Auto-calculate progress from milestones
goalSchema.methods.recalcProgress = function () {
  if (!this.milestones.length) return;
  const done = this.milestones.filter(m => m.completed).length;
  this.progress = Math.round((done / this.milestones.length) * 100);
};

goalSchema.index({ owner: 1, status: 1 });

module.exports = mongoose.model('Goal', goalSchema);
