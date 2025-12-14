import express from 'express';
import { body, validationResult } from 'express-validator';
import { Habit } from '../models/Habit.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.post(
  '/',
  [
    body('name').isString().isLength({ min: 1 }),
    body('type').isIn(['binary', 'numeric']),
    body('difficulty').optional().isInt({ min: 1, max: 5 }),
    body('tags').optional().isArray(),
    body('icon').optional().isString(),
    body('targetValue').optional().isNumeric(),
    body('weight').isInt({ min: 1, max: 5 }),
  ],
    body('category').optional().isString(),
    body('color').optional().isString(),
    body('note').optional().isString(),
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const habit = await Habit.create({
        userId: req.user.id,
        name: req.body.name,
        type: req.body.type,
        targetValue: req.body.targetValue,
        weight: req.body.weight,
        category: req.body.category,
        color: req.body.color,
        note: req.body.note,
        difficulty: req.body.difficulty,
        tags: req.body.tags,
        icon: req.body.icon,
        frequency: 'daily',
      });
      res.status(201).json(habit);
    } catch (err) {
      console.error('Create habit error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.get('/', async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id, isDeleted: false }).sort({ createdAt: 1 });
    res.json(habits);
  } catch (err) {
    console.error('Get habits error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Seed a set of sample habits for new users / onboarding
router.post('/seed-defaults', async (req, res) => {
  try {
    const existingCount = await Habit.countDocuments({ userId: req.user.id, isDeleted: false });
    if (existingCount > 0) {
      return res.status(400).json({ message: 'You already have habits.' });
    }

    const samples = [
      {
        name: 'Morning walk',
        type: 'binary',
        weight: 4,
        category: 'Health',
        color: '#22c55e',
        icon: '🔥',
        note: '15–20 minute walk after waking up.',
        difficulty: 2,
        tags: ['morning', 'movement'],
      },
      {
        name: 'Deep work session',
        type: 'numeric',
        targetValue: 120,
        weight: 5,
        category: 'Study',
        color: '#38bdf8',
        icon: '📚',
        note: 'Focused, distraction-free work or study time (minutes).',
        difficulty: 4,
        tags: ['deep work', 'focus'],
      },
      {
        name: 'Reading before bed',
        type: 'binary',
        weight: 3,
        category: 'Personal',
        color: '#facc15',
        icon: '⭐',
        note: 'Read at least 10 pages before sleeping.',
        difficulty: 3,
        tags: ['evening', 'reading'],
      },
    ];

    const created = await Habit.insertMany(
      samples.map((h) => ({
        ...h,
        userId: req.user.id,
        frequency: 'daily',
      }))
    );

    res.status(201).json(created);
  } catch (err) {
    console.error('Seed habits error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.put(
  '/:id',
  [
    body('name').optional().isString().isLength({ min: 1 }),
    body('type').optional().isIn(['binary', 'numeric']),
    body('targetValue').optional().isNumeric(),
    body('weight').optional().isInt({ min: 1, max: 5 }),
    body('category').optional().isString(),
    body('color').optional().isString(),
    body('note').optional().isString(),
     body('difficulty').optional().isInt({ min: 1, max: 5 }),
     body('tags').optional().isArray(),
     body('icon').optional().isString(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const habit = await Habit.findOneAndUpdate(
        { _id: req.params.id, userId: req.user.id, isDeleted: false },
        { $set: req.body },
        { new: true }
      );
      if (!habit) {
        return res.status(404).json({ message: 'Habit not found' });
      }
      res.json(habit);
    } catch (err) {
      console.error('Update habit error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.delete('/:id', async (req, res) => {
  try {
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id, isDeleted: false },
      { $set: { isDeleted: true } },
      { new: true }
    );
    if (!habit) {
      return res.status(404).json({ message: 'Habit not found' });
    }
    res.json({ message: 'Habit deleted' });
  } catch (err) {
    console.error('Delete habit error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
