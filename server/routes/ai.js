const express = require('express');
const router = express.Router();
const { chat, getDailyBriefing, suggestTasks, clearMemory } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.post('/chat', chat);
router.get('/briefing', getDailyBriefing);
router.get('/suggest-tasks', suggestTasks);
router.delete('/memory', clearMemory);

module.exports = router;
