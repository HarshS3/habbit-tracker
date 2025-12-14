import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { User } from '../models/User.js';
import { config } from '../config.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').isString().isLength({ min: 1 }),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, password } = req.body;

    try {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) {
        return res.status(409).json({ message: 'Email already in use' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email: email.toLowerCase(), passwordHash });

      const token = jwt.sign({ userId: user._id }, config.jwtSecret, { expiresIn: '7d' });

      res.status(201).json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          dailyReminderTime: user.dailyReminderTime || null,
        },
      });
    } catch (err) {
      console.error('Register error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    try {
      const user = await User.findOne({ email: email.toLowerCase() });
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const token = jwt.sign({ userId: user._id }, config.jwtSecret, { expiresIn: '7d' });

      res.json({
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          dailyReminderTime: user.dailyReminderTime || null,
        },
      });
    } catch (err) {
      console.error('Login error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

// Update user preferences such as dailyReminderTime
router.put(
  '/preferences',
  authMiddleware,
  [body('dailyReminderTime').optional().isString()],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { $set: { dailyReminderTime: req.body.dailyReminderTime } },
        { new: true }
      );
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({
        id: user._id,
        name: user.name,
        email: user.email,
        dailyReminderTime: user.dailyReminderTime || null,
      });
    } catch (err) {
      console.error('Update preferences error', err);
      res.status(500).json({ message: 'Server error' });
    }
  }
);

export default router;
