import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { api, setAuthToken } from '../utils/api.js';
import { useAuth } from '../state/AuthContext.jsx';

export function WeeklyGridPage() {
  const { token } = useAuth();
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  const today = useMemo(() => dayjs(), []);

  const weekDays = useMemo(() => {
    const startOfWeek = today.startOf('day').subtract(today.day(), 'day'); // Sunday as first day
    return Array.from({ length: 7 }, (_, i) => startOfWeek.add(i, 'day'));
  }, [today]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [habRes, logsRes] = await Promise.all([
          api.get('/habits'),
          api.get('/logs/range', {
            params: {
              start: weekDays[0].format('YYYY-MM-DD'),
              end: weekDays[weekDays.length - 1].format('YYYY-MM-DD'),
            },
          }),
        ]);
        setHabits(habRes.data);
        setLogs(logsRes.data);
      } finally {
        setLoading(false);
      }
    }

    if (weekDays.length > 0) {
      load();
    }
  }, [weekDays]);

  const logMap = useMemo(() => {
    const map = new Map();
    for (const log of logs) {
      map.set(`${log.habitId}-${log.date}`, log);
    }
    return map;
  }, [logs]);

  function isDone(habitId, dateStr) {
    const log = logMap.get(`${habitId}-${dateStr}`);
    if (!log) return false;
    return log.value && log.value > 0;
  }
  async function toggleLog(habit, dateStr) {
    if (habit.type !== 'binary') return;

    const existing = logMap.get(`${habit._id}-${dateStr}`);
    const current = existing && existing.value > 0 ? 1 : 0;
    const next = current === 1 ? 0 : 1;

    await api.post('/logs', {
      habitId: habit._id,
      date: dateStr,
      value: next,
    });

    const res = await api.get('/logs/range', {
      params: {
        start: weekDays[0].format('YYYY-MM-DD'),
        end: weekDays[weekDays.length - 1].format('YYYY-MM-DD'),
      },
    });
    setLogs(res.data);
  }

  if (loading)
    return (
      <div className="space-y-6">
        <section>
          <div className="h-6 w-40 animate-pulse rounded bg-slate-800" />
          <div className="mt-2 h-4 w-72 animate-pulse rounded bg-slate-800" />
        </section>
        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="h-40 w-full animate-pulse rounded-md bg-slate-800" />
        </section>
      </div>
    );

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold">Weekly Grid</h1>
        <p className="text-sm text-slate-400">
          This week&apos;s habits vs dates. Each cell shows whether a habit was done (green) or not (red).
        </p>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 overflow-x-auto">
        <table className="min-w-full text-xs text-slate-200">
          <thead>
            <tr>
              <th className="px-3 py-2 text-left text-[11px] font-semibold text-slate-400">Habit</th>
              {weekDays.map((d) => (
                <th
                  key={d.format('YYYY-MM-DD')}
                  className="px-2 py-2 text-center text-[11px] font-semibold text-slate-400 whitespace-nowrap"
                >
                  <div>{d.format('ddd')}</div>
                  <div className="text-[10px] text-slate-500">{d.format('MM/DD')}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {habits.length === 0 && (
              <tr>
                <td colSpan={weekDays.length + 1} className="px-3 py-4 text-center text-xs text-slate-400">
                  No habits yet. Create some on the Habits tab.
                </td>
              </tr>
            )}
            {habits.map((habit) => (
              <tr key={habit._id} className="border-t border-slate-800">
                <td className="px-3 py-2 text-xs font-medium whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full border border-slate-700"
                      style={{ backgroundColor: habit.color || '#22c55e' }}
                    />
                    <span>{habit.name}</span>
                  </div>
                </td>
                {weekDays.map((d) => {
                  const dateStr = d.format('YYYY-MM-DD');
                  const isFuture = d.isAfter(today, 'day');
                  const done = !isFuture && isDone(habit._id, dateStr);

                  const cellClass = isFuture
                    ? 'bg-slate-800 border-slate-700 text-slate-400'
                    : done
                      ? 'bg-emerald-500/80 border-emerald-400 text-slate-950'
                      : 'bg-red-500/20 border-red-400 text-red-100';

                  const label = isFuture ? '-' : done ? '✓' : '×';

                  return (
                    <td key={dateStr} className="px-2 py-1 text-center">
                      <div
                        onClick={() => {
                          if (!isFuture && habit.type === 'binary') toggleLog(habit, dateStr);
                        }}
                        className={`mx-auto h-7 w-7 rounded-md text-[11px] font-medium flex items-center justify-center border ${
                          habit.type === 'binary' && !isFuture ? 'cursor-pointer ' : 'cursor-default '
                        }${cellClass}`}
                      >
                        {label}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-3 flex items-center gap-3 text-[11px] text-slate-400">
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-emerald-500/80 border border-emerald-400" />
            <span>Done</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-red-500/20 border border-red-400" />
            <span>Not done</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="h-3 w-3 rounded-sm bg-slate-800 border border-slate-700" />
            <span>Future day (-)</span>
          </div>
        </div>
      </section>
    </div>
  );
}
