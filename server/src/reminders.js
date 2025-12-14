import dayjs from 'dayjs';
import { User } from './models/User.js';
import { sendReminderEmail } from './services/email.js';

let started = false;

export function startReminderScheduler() {
  if (started) return;
  started = true;

  if (!process.env.SMTP_HOST) {
    console.log('Reminder scheduler: SMTP_HOST not set, email reminders disabled.');
    return;
  }

  console.log('Starting reminder scheduler');

  setInterval(async () => {
    const now = dayjs();
    const timeStr = now.format('HH:mm');

    try {
      const users = await User.find({ dailyReminderTime: timeStr });
      if (!users.length) return;

      for (const u of users) {
        try {
          await sendReminderEmail(u);
        } catch (err) {
          console.error('Failed to send reminder email', err);
        }
      }
    } catch (err) {
      console.error('Reminder scheduler error', err);
    }
  }, 60000);
}
