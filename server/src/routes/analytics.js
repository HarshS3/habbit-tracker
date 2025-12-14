import express from 'express';
import dayjs from 'dayjs';
import { Habit } from '../models/Habit.js';
import { HabitLog } from '../models/HabitLog.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.use(authMiddleware);

function computeCompletion(habit, value) {
  if (habit.type === 'binary') {
    return value === 1 ? 1 : 0;
  }
  const target = habit.targetValue || 0;
  if (target <= 0) return 0;
  const ratio = value / target;
  return Math.min(ratio, 1);
}

async function computeDailyScore(userId, dateStr) {
  const habits = await Habit.find({ userId, isDeleted: false });
  if (!habits.length) return { score: 0, details: [] };

  const logs = await HabitLog.find({ userId, date: dateStr });
  const logsByHabit = new Map();
  for (const log of logs) {
    logsByHabit.set(log.habitId.toString(), log);
  }

  let totalWeight = 0;
  let achievedWeight = 0;
  const details = [];

  for (const habit of habits) {
    const log = logsByHabit.get(habit._id.toString());
    const value = log ? log.value : 0;
    const completionRatio = computeCompletion(habit, value);
    const contribution = completionRatio * habit.weight;

    totalWeight += habit.weight;
    achievedWeight += contribution;

    details.push({
      habitId: habit._id,
      name: habit.name,
      completionRatio,
      contribution,
      weight: habit.weight,
    });
  }

  const score = totalWeight > 0 ? achievedWeight / totalWeight : 0;
  return { score, details };
}

router.get('/daily', async (req, res) => {
  const date = dayjs(req.query.date || dayjs()).format('YYYY-MM-DD');
  try {
    const result = await computeDailyScore(req.user.id, date);
    res.json({ date, ...result });
  } catch (err) {
    console.error('Daily analytics error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/weekly', async (req, res) => {
  const end = dayjs(req.query.end || dayjs());
  const start = end.subtract(6, 'day');
  const days = [];

  try {
    for (let i = 0; i < 7; i++) {
      const d = start.add(i, 'day');
      const dateStr = d.format('YYYY-MM-DD');
      const { score } = await computeDailyScore(req.user.id, dateStr);
      days.push({ date: dateStr, score });
    }

    const avgScore =
      days.length > 0 ? days.reduce((sum, d) => sum + d.score, 0) / days.length : 0;

    res.json({
      start: start.format('YYYY-MM-DD'),
      end: end.format('YYYY-MM-DD'),
      days,
      averageScore: avgScore,
    });
  } catch (err) {
    console.error('Weekly analytics error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/monthly', async (req, res) => {
  const ref = dayjs(req.query.month || dayjs());
  const start = ref.startOf('month');
  const end = ref.endOf('month');

  const days = [];

  try {
    let cursor = start;
    while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
      const dateStr = cursor.format('YYYY-MM-DD');
      const { score } = await computeDailyScore(req.user.id, dateStr);
      days.push({ date: dateStr, score });
      cursor = cursor.add(1, 'day');
    }

    const avgScore =
      days.length > 0 ? days.reduce((sum, d) => sum + d.score, 0) / days.length : 0;

    res.json({
      month: ref.format('YYYY-MM'),
      days,
      averageScore: avgScore,
    });
  } catch (err) {
    console.error('Monthly analytics error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/streaks', async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user.id, isDeleted: false });
    const habitIds = habits.map((h) => h._id);
    const logs = await HabitLog.find({ userId: req.user.id, habitId: { $in: habitIds } }).sort({
      date: 1,
    });

    const logsByHabit = new Map();
    for (const log of logs) {
      const key = log.habitId.toString();
      if (!logsByHabit.has(key)) logsByHabit.set(key, []);
      logsByHabit.get(key).push(log);
    }

    const result = [];

    for (const habit of habits) {
      const habitLogs = logsByHabit.get(habit._id.toString()) || [];
      let longest = 0;
      let current = 0;
      let prevDate = null;

      for (const log of habitLogs) {
        const isComplete = computeCompletion(habit, log.value) >= 1;
        if (!isComplete) continue;

        const d = dayjs(log.date);
        if (prevDate && d.diff(prevDate, 'day') === 1) {
          current += 1;
        } else {
          current = 1;
        }
        prevDate = d;
        if (current > longest) longest = current;
      }

      result.push({
        habitId: habit._id,
        name: habit.name,
        longestStreak: longest,
      });
    }

    res.json(result);
  } catch (err) {
    console.error('Streaks analytics error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Per-habit stats over a recent window (e.g., 30 days)
router.get('/habits', async (req, res) => {
  const windowDays = Number(req.query.windowDays) || 30;
  const end = dayjs(req.query.end || dayjs());
  const start = end.subtract(windowDays - 1, 'day');

  try {
    const habits = await Habit.find({ userId: req.user.id, isDeleted: false });
    const habitIds = habits.map((h) => h._id);

    const logs = await HabitLog.find({
      userId: req.user.id,
      habitId: { $in: habitIds },
      date: { $gte: start.format('YYYY-MM-DD'), $lte: end.format('YYYY-MM-DD') },
    });

    const logsByHabit = new Map();
    for (const log of logs) {
      const hid = log.habitId.toString();
      if (!logsByHabit.has(hid)) logsByHabit.set(hid, []);
      logsByHabit.get(hid).push(log);
    }

    const results = [];

    for (const habit of habits) {
      const hid = habit._id.toString();
      const habitLogs = logsByHabit.get(hid) || [];

      let completedDays = 0;
      let best = null;
      let worst = null;
      const seenDates = new Set();

      for (const log of habitLogs) {
        const ratio = computeCompletion(habit, log.value);
        if (!seenDates.has(log.date)) {
          if (ratio >= 1) completedDays += 1;
          seenDates.add(log.date);
        }
        if (!best || ratio > best.completionRatio) best = { date: log.date, completionRatio: ratio };
        if (!worst || ratio < worst.completionRatio) worst = { date: log.date, completionRatio: ratio };
      }

      const consistency = windowDays > 0 ? completedDays / windowDays : 0;

      results.push({
        habitId: habit._id,
        name: habit.name,
        consistency,
        bestDay: best,
        worstDay: worst,
      });
    }

    res.json({ start: start.format('YYYY-MM-DD'), end: end.format('YYYY-MM-DD'), windowDays, habits: results });
  } catch (err) {
    console.error('Per-habit analytics error', err);
    res.status(500).json({ message: 'Server error' });
  }
});

export default router;
