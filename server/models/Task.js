const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters'],
  },
  description: { type: String, maxlength: 2000 },
  status: {
    type: String,
    enum: ['todo', 'in_progress', 'done', 'archived'],
    default: 'todo',
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium',
  },
  dueDate: { type: Date },
  completedAt: { type: Date },
  tags: [{ type: String, trim: true }],
  attachments: [{
    url: String,
    publicId: String,
    name: String,
    type: String,
  }],
  aiSuggested: { type: Boolean, default: false },
  aiReason: { type: String },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  workspace: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workspace',
  },
  assignees: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  goal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Goal',
  },
  order: { type: Number, default: 0 },
}, { timestamps: true });

taskSchema.index({ owner: 1, status: 1 });
taskSchema.index({ dueDate: 1 });
taskSchema.index({ workspace: 1 });

module.exports = mongoose.model('Task', taskSchema);
