const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Habit name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  description: { type: String, maxlength: 500 },
  icon: { type: String, default: '⚡' },
  color: { type: String, default: '#7F77DD' },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'custom'],
    default: 'daily',
  },
  targetDays: [{ type: Number, min: 0, max: 6 }], // 0=Sun, 6=Sat
  targetCount: { type: Number, default: 1 },
  unit: { type: String, default: 'times' },
  completions: [{
    date: { type: Date, required: true },
    count: { type: Number, default: 1 },
    note: String,
  }],
  currentStreak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 },
  totalCompletions: { type: Number, default: 0 },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Check if completed today
habitSchema.methods.isCompletedToday = function () {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return this.completions.some(c => {
    const d = new Date(c.date);
    d.setHours(0, 0, 0, 0);
    return d.getTime() === today.getTime();
  });
};

// Update streak
habitSchema.methods.updateStreak = function () {
  const sortedDates = this.completions
    .map(c => new Date(c.date))
    .sort((a, b) => b - a);

  if (!sortedDates.length) {
    this.currentStreak = 0;
    return;
  }

  let streak = 1;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const lastDate = new Date(sortedDates[0]);
  lastDate.setHours(0, 0, 0, 0);

  const diffDays = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) {
    this.currentStreak = 0;
    return;
  }

  for (let i = 1; i < sortedDates.length; i++) {
    const diff = Math.floor((sortedDates[i - 1] - sortedDates[i]) / (1000 * 60 * 60 * 24));
    if (diff === 1) streak++;
    else break;
  }

  this.currentStreak = streak;
  if (streak > this.longestStreak) this.longestStreak = streak;
};

habitSchema.index({ owner: 1, isActive: 1 });

module.exports = mongoose.model('Habit', habitSchema);
