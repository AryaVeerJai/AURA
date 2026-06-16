const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getTasks, createTask, updateTask, deleteTask, reorderTasks, getTodayTasks } = require('../controllers/taskController');
const { protect } = require('../middleware/auth');

// Inject io into req
router.use((req, res, next) => {
  req.io = req.app.get('io');
  next();
});

router.use(protect);

router.get('/', getTasks);
router.get('/today', getTodayTasks);
router.post('/', [
  body('title').trim().notEmpty().withMessage('Task title is required'),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('status').optional().isIn(['todo', 'in_progress', 'done', 'archived']),
], createTask);
router.patch('/reorder', reorderTasks);
router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);

module.exports = router;
