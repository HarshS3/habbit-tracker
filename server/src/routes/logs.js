import express from 'express';
import { body, validationResult, query } from 'express-validator';
import dayjs from 'dayjs';
import { HabitLog } from '../models/HabitLog.js';
import { Habit } from '../models/Habit.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

router.post(
  '/',
  [
    body('habitId').isString(),
    body('date').isString(),
    body('value').isNumeric(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { habitId, date, value } = req.body;

    const normalizedDate = dayjs(date).format('YYYY-MM-DD');

    try {
      const habit = await Habit.findOne({ _id: habitId, userId: req.user.id, isDeleted: false });
      if (!habit) {
        return res.status(404).json({ message: 'Habit not found' });
      }

      const log = await HabitLog.findOneAndUpdate(
        { habitId, userId: req.user.id, date: normalizedDate },
        { $set: { value } },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );

      res.status(201).json(log);
    } catch (err) {
      console.error('Create log error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.get(
  '/',
  [query('date').isString()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const normalizedDate = dayjs(req.query.date).format('YYYY-MM-DD');

    try {
      const logs = await HabitLog.find({ userId: req.user.id, date: normalizedDate });
      res.json(logs);
    } catch (err) {
      console.error('Get logs error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.get(
  '/range',
  [query('start').isString(), query('end').isString()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const start = dayjs(req.query.start).format('YYYY-MM-DD');
    const end = dayjs(req.query.end).format('YYYY-MM-DD');

    try {
      const logs = await HabitLog.find({
        userId: req.user.id,
        date: { $gte: start, $lte: end },
      });
      res.json(logs);
    } catch (err) {
      console.error('Get logs range error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

export default router;
