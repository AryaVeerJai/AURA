const Task = require('../models/Task');
const { validationResult } = require('express-validator');

exports.getTasks = async (req, res) => {
  try {
    const { status, priority, workspace, goal, search, page = 1, limit = 50 } = req.query;
    const filter = { owner: req.user._id };

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (workspace) filter.workspace = workspace;
    if (goal) filter.goal = goal;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const skip = (page - 1) * limit;
    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .populate('assignees', 'name avatar presenceColor')
        .populate('goal', 'title color')
        .sort({ order: 1, createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      Task.countDocuments(filter),
    ]);

    res.json({ tasks, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
};

exports.createTask = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }

    const task = await Task.create({ ...req.body, owner: req.user._id });
    await task.populate('assignees', 'name avatar presenceColor');

    // Emit real-time update if in workspace
    if (task.workspace && req.io) {
      req.io.to(`workspace:${task.workspace}`).emit('task:created', task);
    }

    res.status(201).json({ task });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Auto-set completedAt
    if (req.body.status === 'done' && task.status !== 'done') {
      req.body.completedAt = new Date();
    } else if (req.body.status && req.body.status !== 'done') {
      req.body.completedAt = null;
    }

    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('assignees', 'name avatar presenceColor');

    // Emit real-time update
    if (updated.workspace && req.io) {
      req.io.to(`workspace:${updated.workspace}`).emit('task:updated', updated);
    }

    res.json({ task: updated });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task' });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    if (task.workspace && req.io) {
      req.io.to(`workspace:${task.workspace}`).emit('task:deleted', { id: task._id });
    }

    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
};

exports.reorderTasks = async (req, res) => {
  try {
    const { tasks } = req.body; // [{ id, order }]
    const updates = tasks.map(({ id, order }) =>
      Task.updateOne({ _id: id, owner: req.user._id }, { order })
    );
    await Promise.all(updates);
    res.json({ message: 'Tasks reordered' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reorder tasks' });
  }
};

exports.getTodayTasks = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const tasks = await Task.find({
      owner: req.user._id,
      status: { $ne: 'archived' },
      $or: [
        { dueDate: { $gte: today, $lt: tomorrow } },
        { dueDate: null, status: { $in: ['todo', 'in_progress'] } },
      ],
    }).sort({ priority: -1, order: 1 }).limit(20);

    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch today\'s tasks' });
  }
};
