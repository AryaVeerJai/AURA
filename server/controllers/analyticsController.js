const Task = require('../models/Task');
const Habit = require('../models/Habit');
const Goal = require('../models/Goal');

exports.getDashboardStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [taskStats, habitStats, goalStats, recentActivity] = await Promise.all([
      // Task stats
      Task.aggregate([
        { $match: { owner: userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),

      // Habit completion rate this week
      Habit.aggregate([
        { $match: { owner: userId, isActive: true } },
        {
          $project: {
            name: 1,
            currentStreak: 1,
            longestStreak: 1,
            weeklyCompletions: {
              $size: {
                $filter: {
                  input: '$completions',
                  cond: { $gte: ['$$this.date', weekAgo] },
                },
              },
            },
          },
        },
      ]),

      // Goal progress
      Goal.aggregate([
        { $match: { owner: userId } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            avgProgress: { $avg: '$progress' },
          },
        },
      ]),

      // Tasks completed per day (last 30 days)
      Task.aggregate([
        {
          $match: {
            owner: userId,
            status: 'done',
            completedAt: { $gte: monthAgo },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: '%Y-%m-%d', date: '$completedAt' },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    // Format task stats
    const taskSummary = { todo: 0, in_progress: 0, done: 0, archived: 0 };
    taskStats.forEach(s => { taskSummary[s._id] = s.count; });

    // Calculate overdue
    const overdueCount = await Task.countDocuments({
      owner: userId,
      status: { $nin: ['done', 'archived'] },
      dueDate: { $lt: now },
    });

    res.json({
      tasks: { ...taskSummary, overdue: overdueCount },
      habits: habitStats,
      goals: goalStats,
      activity: recentActivity,
    });
  } catch (err) {
    console.error('Analytics error:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
};

exports.getProductivityHeatmap = async (req, res) => {
  try {
    const yearAgo = new Date();
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);

    const completions = await Task.aggregate([
      {
        $match: {
          owner: req.user._id,
          status: 'done',
          completedAt: { $gte: yearAgo },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ heatmap: completions });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch heatmap' });
  }
};

exports.getWeeklyReport = async (req, res) => {
  try {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [tasksCompleted, tasksCreated, habitsCompleted] = await Promise.all([
      Task.countDocuments({ owner: req.user._id, status: 'done', completedAt: { $gte: weekAgo } }),
      Task.countDocuments({ owner: req.user._id, createdAt: { $gte: weekAgo } }),
      Habit.aggregate([
        { $match: { owner: req.user._id, isActive: true } },
        {
          $project: {
            name: 1,
            weekCompletions: {
              $size: {
                $filter: {
                  input: '$completions',
                  cond: { $gte: ['$$this.date', weekAgo] },
                },
              },
            },
          },
        },
      ]),
    ]);

    res.json({
      tasksCompleted,
      tasksCreated,
      habitsCompleted,
      week: weekAgo.toISOString(),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate weekly report' });
  }
};
