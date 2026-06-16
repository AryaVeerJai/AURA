const Habit = require('../models/Habit');
const { validationResult } = require('express-validator');

exports.getHabits = async (req, res) => {
  try {
    const habits = await Habit.find({ owner: req.user._id, isActive: true })
      .sort({ createdAt: -1 });
    res.json({ habits });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch habits' });
  }
};

exports.createHabit = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    const habit = await Habit.create({ ...req.body, owner: req.user._id });
    res.status(201).json({ habit });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create habit' });
  }
};

exports.updateHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    res.json({ habit });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update habit' });
  }
};

exports.deleteHabit = async (req, res) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { isActive: false },
      { new: true }
    );
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    res.json({ message: 'Habit archived' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete habit' });
  }
};

exports.logCompletion = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, owner: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const { date = new Date(), count = 1, note } = req.body;
    const logDate = new Date(date);
    logDate.setHours(0, 0, 0, 0);

    // Check if already logged today
    const existingIndex = habit.completions.findIndex(c => {
      const d = new Date(c.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === logDate.getTime();
    });

    if (existingIndex >= 0) {
      // Update existing
      habit.completions[existingIndex].count = count;
      if (note) habit.completions[existingIndex].note = note;
    } else {
      habit.completions.push({ date: logDate, count, note });
    }

    habit.totalCompletions = habit.completions.length;
    habit.updateStreak();
    await habit.save();

    res.json({ habit });
  } catch (err) {
    res.status(500).json({ error: 'Failed to log completion' });
  }
};

exports.undoCompletion = async (req, res) => {
  try {
    const habit = await Habit.findOne({ _id: req.params.id, owner: req.user._id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    habit.completions = habit.completions.filter(c => {
      const d = new Date(c.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime() !== today.getTime();
    });

    habit.totalCompletions = habit.completions.length;
    habit.updateStreak();
    await habit.save();

    res.json({ habit });
  } catch (err) {
    res.status(500).json({ error: 'Failed to undo completion' });
  }
};
