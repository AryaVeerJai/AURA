// routes/habits.js
const express = require('express');
const { body } = require('express-validator');
const habitRouter = express.Router();
const { getHabits, createHabit, updateHabit, deleteHabit, logCompletion, undoCompletion } = require('../controllers/habitController');
const { protect } = require('../middleware/auth');

habitRouter.use(protect);
habitRouter.get('/', getHabits);
habitRouter.post('/', [body('name').trim().notEmpty().withMessage('Habit name is required')], createHabit);
habitRouter.patch('/:id', updateHabit);
habitRouter.delete('/:id', deleteHabit);
habitRouter.post('/:id/complete', logCompletion);
habitRouter.delete('/:id/complete', undoCompletion);

module.exports = habitRouter;
