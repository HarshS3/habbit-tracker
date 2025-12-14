import { useEffect, useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { api } from '../utils/api.js';
import { useAuth } from '../state/AuthContext.jsx';
import { useToast } from '../state/ToastContext.jsx';
import { setAuthToken } from '../utils/api.js';

export function DashboardPage() {
  const { token, user, setUser } = useAuth();
  const { addToast } = useToast();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [daily, setDaily] = useState(null);
  const [streaks, setStreaks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingReminder, setSavingReminder] = useState(false);
  const lastNotifiedDateRef = useRef(null);

  const today = useMemo(() => dayjs().format('YYYY-MM-DD'), []);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  useEffect(() => {
    async function fetchAll() {
      setLoading(true);
      try {
        const [habRes, logRes, dailyRes, streakRes] = await Promise.all([
          api.get('/habits'),
          api.get('/logs', { params: { date: today } }),
          api.get('/analytics/daily', { params: { date: today } }),
          api.get('/analytics/streaks'),
        ]);
        setHabits(habRes.data);
        setLogs(logRes.data);
        setDaily(dailyRes.data);
        setStreaks(streakRes.data);
      } finally {
        setLoading(false);
      }
    }
    fetchAll();
  }, [today]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!user?.dailyReminderTime) return;
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    const interval = setInterval(() => {
      if (!user?.dailyReminderTime) return;
      if (typeof Notification === 'undefined') return;

      const now = new Date();
      const timeStr = now.toTimeString().slice(0, 5); // HH:MM
      const dateStr = now.toISOString().slice(0, 10);

      if (timeStr === user.dailyReminderTime && lastNotifiedDateRef.current !== dateStr) {
        if (Notification.permission === 'granted') {
          try {
            new Notification('Time to log your habits', {
              body: "Open Habit Tracker and check off today's habits.",
            });
          } catch {}
        }
        addToast({ type: 'success', message: "Reminder: time to log today's habits." });
        lastNotifiedDateRef.current = dateStr;
      }
    }, 60000);

    return () => clearInterval(interval);
  }, [user?.dailyReminderTime, addToast]);

  const logsByHabit = useMemo(() => {
    const map = new Map();
    for (const log of logs) map.set(log.habitId, log);
    return map;
  }, [logs]);

  const streakByHabit = useMemo(() => {
    const map = new Map();
    for (const s of streaks) map.set(s.habitId, s.longestStreak);
    return map;
  }, [streaks]);

  const remainingToday = useMemo(() => {
    if (!daily?.details) return [];
    return daily.details.filter((d) => (d.completionRatio || 0) < 1);
  }, [daily]);

  async function updateLog(habit, nextValue) {
    await api.post('/logs', {
      habitId: habit._id,
      date: today,
      value: nextValue,
    });
    const [logRes, dailyRes, streakRes] = await Promise.all([
      api.get('/logs', { params: { date: today } }),
      api.get('/analytics/daily', { params: { date: today } }),
      api.get('/analytics/streaks'),
    ]);
    setLogs(logRes.data);
    setDaily(dailyRes.data);
    setStreaks(streakRes.data);
  }

  async function saveReminderTime(e) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const time = formData.get('dailyReminderTime');
    setSavingReminder(true);
    try {
      const res = await api.put('/auth/preferences', { dailyReminderTime: time || null });
      setUser((prev) => ({ ...(prev || {}), ...res.data }));
      addToast({ type: 'success', message: 'Reminder time updated' });
    } finally {
      setSavingReminder(false);
    }
  }
  if (loading)
    return (
      <div className="space-y-6">
        <section className="flex items-center justify-between">
          <div>
            <div className="h-6 w-32 animate-pulse rounded bg-slate-800" />
            <div className="mt-2 h-4 w-40 animate-pulse rounded bg-slate-800" />
          </div>
          <div className="h-16 w-40 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
        </section>
        <section className="space-y-3">
          <div className="h-4 w-24 animate-pulse rounded bg-slate-800" />
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-16 w-full animate-pulse rounded-lg border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        </section>
      </div>
    );

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Today</h1>
          <p className="text-sm text-slate-400">{today}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 text-right">
          <p className="text-xs text-slate-400">Today's Goal Score</p>
          <p className="text-2xl font-bold text-emerald-400">
            {Math.round((daily?.score || 0) * 100)}%
          </p>
        </div>
      </section>

      {remainingToday.length > 0 && (
        <section className="rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-xs text-amber-100">
          <p className="font-semibold text-amber-200">
            {remainingToday.length === 1
              ? '1 habit still waiting for you today.'
              : `${remainingToday.length} habits still waiting for you today.`}
          </p>
          <p className="mt-1 text-[11px]">
            {`Focus on `}
            {remainingToday
              .slice(0, 3)
              .map((h) => h.name)
              .join(', ')}
            {remainingToday.length > 3 ? ' and more. ' : '. '}
            You&apos;re one small session away from a stronger streak—let&apos;s finish strong.
          </p>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <h2 className="text-xs font-semibold text-slate-300">Daily reminder</h2>
          <p className="mt-1 text-[11px] text-slate-500">
            Pick a local time and we&apos;ll remind you in the app to log today&apos;s habits.
          </p>
          <form onSubmit={saveReminderTime} className="mt-2 flex items-center gap-2">
            <input
              type="time"
              name="dailyReminderTime"
              defaultValue={user?.dailyReminderTime || ''}
              className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={savingReminder}
              className="rounded-md bg-emerald-500 px-2 py-1 text-[11px] font-medium text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              Save
            </button>
          </form>
        </div>
        {habits.length === 0 && (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/40 p-3">
            <h2 className="text-xs font-semibold text-slate-300">New here?</h2>
            <p className="mt-1 text-[11px] text-slate-500">
              You don&apos;t have any habits yet. Head over to the Habits tab to create your first ones or use the sample habits wizard.
            </p>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-300">Habits</h2>
        {habits.length === 0 && (
          <p className="text-sm text-slate-400">No habits yet. Create one on the Habits page.</p>
        )}
        <div className="space-y-2">
          {habits.map((habit) => {
            const log = logsByHabit.get(habit._id) || null;
            const value = log?.value ?? 0;
            const isBinary = habit.type === 'binary';
            const longest = streakByHabit.get(habit._id) || 0;

            return (
              <div
                key={habit._id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">{habit.name}</p>
                  <p className="text-xs text-slate-400">
                    Weight {habit.weight}
                    {habit.type === 'numeric' && habit.targetValue
                      ? ` 							Target ${habit.targetValue}`
                      : ''}
                  </p>
                  <p className="text-xs text-slate-400">Longest streak: {longest} days</p>
                </div>
                <div className="flex items-center gap-3">
                  {isBinary ? (
                    <button
                      onClick={() => updateLog(habit, value === 1 ? 0 : 1)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border ${{
                        true: 'bg-emerald-500 text-slate-950 border-emerald-400',
                        false: 'border-slate-700 bg-slate-950 text-slate-200',
                      }[value === 1]}`}
                    >
                      {value === 1 ? 'Done' : 'Mark Done'}
                    </button>
                  ) : (
                    <input
                      type="number"
                      className="w-24 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs"
                      value={value}
                      onChange={(e) => updateLog(habit, Number(e.target.value))}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
