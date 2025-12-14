import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { api, setAuthToken } from '../utils/api.js';
import { useAuth } from '../state/AuthContext.jsx';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import { useToast } from '../state/ToastContext.jsx';

const COLORS = ['#34d399', '#38bdf8', '#f97316', '#e879f9', '#f97373', '#a3e635'];

export function AnalyticsPage() {
  const { token } = useAuth();
  const [weekly, setWeekly] = useState(null);
  const [monthly, setMonthly] = useState(null);
  const [daily, setDaily] = useState(null);
  const [streaks, setStreaks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [habitStats, setHabitStats] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  const today = useMemo(() => dayjs(), []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [weeklyRes, monthlyRes, dailyRes, streakRes, habitStatsRes] = await Promise.all([
          api.get('/analytics/weekly', { params: { end: today.format('YYYY-MM-DD') } }),
          api.get('/analytics/monthly', { params: { month: today.format('YYYY-MM') } }),
          api.get('/analytics/daily', { params: { date: today.format('YYYY-MM-DD') } }),
          api.get('/analytics/streaks'),
          api.get('/analytics/habits', { params: { windowDays: 30, end: today.format('YYYY-MM-DD') } }),
        ]);
        setWeekly(weeklyRes.data);
        setMonthly(monthlyRes.data);
        setDaily(dailyRes.data);
        setStreaks(streakRes.data);
        setHabitStats(habitStatsRes.data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [today]);

  const habitPieData = useMemo(() => {
    if (!daily?.details) return [];
    return daily.details.map((d) => ({
      name: d.name,
      value: d.contribution,
    }));
  }, [daily]);

  const weeklyAverage = useMemo(() => {
    if (!weekly?.days || weekly.days.length === 0) return 0;
    const sum = weekly.days.reduce((acc, d) => acc + (d.score || 0), 0);
    return sum / weekly.days.length;
  }, [weekly]);

  const monthlyWithMovingAvg = useMemo(() => {
    const days = monthly?.days || [];
    const window = 7;
    return days.map((d, idx) => {
      let count = 0;
      let sum = 0;
      for (let i = Math.max(0, idx - window + 1); i <= idx; i++) {
        sum += days[i].score || 0;
        count += 1;
      }
      return { ...d, movingAvg: count ? sum / count : 0 };
    });
  }, [monthly]);

  async function downloadCsv() {
    try {
      const end = today;
      const start = end.subtract(29, 'day');
      const [logsRes, habitsRes] = await Promise.all([
        api.get('/logs/range', {
          params: {
            start: start.format('YYYY-MM-DD'),
            end: end.format('YYYY-MM-DD'),
          },
        }),
        api.get('/habits'),
      ]);

      const habitMap = new Map(habitsRes.data.map((h) => [h._id, h.name]));
      const rows = [
        ['date', 'habitId', 'habitName', 'value'],
        ...logsRes.data.map((log) => [
          log.date,
          log.habitId,
          habitMap.get(log.habitId) || '',
          String(log.value),
        ]),
      ];

      const csv = rows.map((r) => r.map((v) => `"${(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'habit-logs.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      addToast({ type: 'success', message: 'CSV export started' });
    } catch (err) {
      console.error(err);
    }
  }

  if (loading)
    return (
      <div className="space-y-6">
        <section>
          <div className="h-6 w-40 animate-pulse rounded bg-slate-800" />
          <div className="mt-2 h-4 w-80 animate-pulse rounded bg-slate-800" />
        </section>
        <section className="grid gap-6 md:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
          <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
        </section>
      </div>
    );

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="text-sm text-slate-400">
          Consistency, goal scores, and how each habit contributes to your progress.
        </p>
      </section>

      <section className="grid gap-3 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-3">
          <p className="text-[11px] text-slate-400">Today&apos;s goal score</p>
          <p className="mt-1 text-xl font-semibold text-emerald-400">
            {Math.round((daily?.score || 0) * 100)}%
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-3">
          <p className="text-[11px] text-slate-400">Last 7 days avg</p>
          <p className="mt-1 text-xl font-semibold text-sky-400">
            {Math.round(weeklyAverage * 100)}%
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-3">
          <p className="text-[11px] text-slate-400">Active habits</p>
          <p className="mt-1 text-xl font-semibold text-amber-300">{streaks.length}</p>
        </div>
      </section>

      <section className="flex justify-end">
        <button
          type="button"
          onClick={downloadCsv}
          className="rounded-md border border-slate-700 bg-slate-900/60 px-3 py-1 text-[11px] text-slate-200 hover:border-emerald-400"
        >
          Download last 30 days logs (CSV)
        </button>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="h-64 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <h2 className="text-xs font-semibold text-slate-300">Weekly Consistency</h2>
          <p className="text-[11px] text-slate-500">Average daily goal scores over last 7 days.</p>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekly?.days || []} margin={{ top: 24, right: 16, left: -16, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
              <Tooltip formatter={(v) => `${Math.round(v * 100)}%`} />
              <Bar dataKey="score" fill="#34d399" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="h-64 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <h2 className="text-xs font-semibold text-slate-300">Monthly Goal Score</h2>
          <p className="text-[11px] text-slate-500">Daily scores for this month.</p>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={monthlyWithMovingAvg} margin={{ top: 24, right: 16, left: -16, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} domain={[0, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} />
              <Tooltip formatter={(v) => `${Math.round(v * 100)}%`} />
              <Line type="monotone" dataKey="score" stroke="#38bdf8" strokeWidth={2} dot={{ r: 2 }} />
              <Line type="monotone" dataKey="movingAvg" stroke="#f97316" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="h-72 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <h2 className="text-xs font-semibold text-slate-300">Habit Contribution (Today)</h2>
          <p className="text-[11px] text-slate-500">How much each habit contributes to today's score.</p>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={habitPieData}
                dataKey="value"
                nameKey="name"
                outerRadius={90}
                label={({ name }) => name}
              >
                {habitPieData.map((entry, index) => (
                  <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(v) => v.toFixed(2)} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-sm">
          <h2 className="text-xs font-semibold text-slate-300">Longest Streaks</h2>
          <p className="text-[11px] text-slate-500">Per-habit longest completed streak.</p>
          <ul className="mt-3 space-y-2">
            {streaks.map((s) => (
              <li
                key={s.habitId}
                className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950 px-3 py-2"
              >
                <span className="text-xs text-slate-200">{s.name}</span>
                <span className="text-xs text-emerald-300">{s.longestStreak} days</span>
              </li>
            ))}
            {streaks.length === 0 && (
              <p className="text-xs text-slate-400">No streak data yet.</p>
            )}
          </ul>
        </div>
      </section>

      {habitStats && (
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
          <h2 className="text-xs font-semibold text-slate-300">Per-habit consistency (last {habitStats.windowDays} days)</h2>
          <p className="text-[11px] text-slate-500">Completion percentage and best/worst days per habit.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full text-left">
              <thead className="text-[11px] text-slate-400">
                <tr>
                  <th className="px-2 py-1">Habit</th>
                  <th className="px-2 py-1">Consistency</th>
                  <th className="px-2 py-1">Best day</th>
                  <th className="px-2 py-1">Worst day</th>
                </tr>
              </thead>
              <tbody>
                {habitStats.habits.map((h) => (
                  <tr key={h.habitId} className="border-t border-slate-800">
                    <td className="px-2 py-1">{h.name}</td>
                    <td className="px-2 py-1">
                      {Math.round((h.consistency || 0) * 100)}%
                    </td>
                    <td className="px-2 py-1">
                      {h.bestDay
                        ? `${h.bestDay.date.slice(5)} (${Math.round(
                            (h.bestDay.completionRatio || 0) * 100
                          )}%)`
                        : '—'}
                    </td>
                    <td className="px-2 py-1">
                      {h.worstDay
                        ? `${h.worstDay.date.slice(5)} (${Math.round(
                            (h.worstDay.completionRatio || 0) * 100
                          )}%)`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
