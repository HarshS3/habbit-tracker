import mongoose from 'mongoose';

const habitSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['binary', 'numeric'], required: true },
    targetValue: { type: Number },
    weight: { type: Number, min: 1, max: 5, required: true },
    difficulty: { type: Number, min: 1, max: 5 },
    tags: [{ type: String, trim: true }],
    icon: { type: String, trim: true },
    category: { type: String, trim: true },
    color: { type: String, trim: true },
    note: { type: String, trim: true },
    frequency: { type: String, enum: ['daily'], default: 'daily' },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' } }
);

export const Habit = mongoose.model('Habit', habitSchema);
