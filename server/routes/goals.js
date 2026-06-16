const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getGoals, createGoal, updateGoal, deleteGoal, updateMilestone } = require('../controllers/goalController');
const { protect } = require('../middleware/auth');

router.use(protect);
router.get('/', getGoals);
router.post('/', [body('title').trim().notEmpty().withMessage('Goal title is required')], createGoal);
router.patch('/:id', updateGoal);
router.delete('/:id', deleteGoal);
router.patch('/:id/milestones/:milestoneId', updateMilestone);

module.exports = router;
