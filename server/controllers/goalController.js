const Goal = require('../models/Goal');
const { validationResult } = require('express-validator');

exports.getGoals = async (req, res) => {
  try {
    const { status, category } = req.query;
    const filter = { owner: req.user._id };
    if (status) filter.status = status;
    if (category) filter.category = category;

    const goals = await Goal.find(filter)
      .populate('linkedTasks', 'title status priority')
      .populate('linkedHabits', 'name currentStreak icon')
      .sort({ createdAt: -1 });

    res.json({ goals });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch goals' });
  }
};

exports.createGoal = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    const goal = await Goal.create({ ...req.body, owner: req.user._id });
    res.status(201).json({ goal });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create goal' });
  }
};

exports.updateGoal = async (req, res) => {
  try {
    const goal = await Goal.findOne({ _id: req.params.id, owner: req.user._id });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    Object.assign(goal, req.body);

    // Auto-complete if 100%
    if (goal.progress >= 100 && goal.status === 'active') {
      goal.status = 'completed';
      goal.completedAt = new Date();
    }

    await goal.save();
    await goal.populate('linkedTasks', 'title status priority');
    await goal.populate('linkedHabits', 'name currentStreak icon');

    res.json({ goal });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update goal' });
  }
};

exports.deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });
    res.json({ message: 'Goal deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete goal' });
  }
};

exports.updateMilestone = async (req, res) => {
  try {
    const { milestoneId } = req.params;
    const { completed } = req.body;

    const goal = await Goal.findOne({ _id: req.params.id, owner: req.user._id });
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    const milestone = goal.milestones.id(milestoneId);
    if (!milestone) return res.status(404).json({ error: 'Milestone not found' });

    milestone.completed = completed;
    milestone.completedAt = completed ? new Date() : null;
    goal.recalcProgress();
    await goal.save();

    res.json({ goal });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update milestone' });
  }
};
