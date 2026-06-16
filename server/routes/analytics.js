const express = require('express');
const router = express.Router();
const { getDashboardStats, getProductivityHeatmap, getWeeklyReport } = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/dashboard', getDashboardStats);
router.get('/heatmap', getProductivityHeatmap);
router.get('/weekly', getWeeklyReport);

module.exports = router;
