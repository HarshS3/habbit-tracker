import { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { api, setAuthToken } from '../utils/api.js';
import { useAuth } from '../state/AuthContext.jsx';

function buildMonthDays(reference) {
  const start = reference.startOf('month');
  const end = reference.endOf('month');
  const days = [];
  let cursor = start;
  while (cursor.isBefore(end) || cursor.isSame(end, 'day')) {
    days.push(cursor);
    cursor = cursor.add(1, 'day');
  }
  return days;
}

export function CalendarPage() {
  const { token } = useAuth();
  const [month, setMonth] = useState(dayjs());
  const [logs, setLogs] = useState([]);
  const [habits, setHabits] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedLogs, setSelectedLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  const monthDays = useMemo(() => buildMonthDays(month), [month]);

  useEffect(() => {
    async function load() {
      const start = month.startOf('month').format('YYYY-MM-DD');
      const end = month.endOf('month').format('YYYY-MM-DD');
      setLoading(true);
      try {
        const [logsRes, habitsRes] = await Promise.all([
          api.get('/logs/range', { params: { start, end } }),
          api.get('/habits'),
        ]);
        setLogs(logsRes.data);
        setHabits(habitsRes.data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [month]);

  const logsByDate = useMemo(() => {
    const map = new Map();
    for (const log of logs) {
      if (!map.has(log.date)) map.set(log.date, []);
      map.get(log.date).push(log);
    }
    return map;
  }, [logs]);

  function dateColor(dateStr) {
    const entries = logsByDate.get(dateStr);
    if (!entries || entries.length === 0) return 'bg-slate-800 text-slate-300';
    const anyCompleted = entries.some((l) => l.value && l.value > 0);
    return anyCompleted
      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
      : 'bg-red-500/10 border-red-400 text-red-200';
  }

  function openDay(dateStr) {
    setSelectedDate(dateStr);
    setSelectedLogs(logsByDate.get(dateStr) || []);
  }

  const habitById = useMemo(() => {
    const map = new Map();
    for (const h of habits) map.set(h._id, h);
    return map;
  }, [habits]);

  if (loading)
    return (
      <div className="space-y-6">
        <section className="flex items-center justify-between">
          <div>
            <div className="h-6 w-32 animate-pulse rounded bg-slate-800" />
            <div className="mt-2 h-4 w-48 animate-pulse rounded bg-slate-800" />
          </div>
          <div className="h-8 w-32 animate-pulse rounded-md border border-slate-800 bg-slate-900/60" />
        </section>
        <section className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
          <div className="h-64 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60" />
        </section>
      </div>
    );

  return (
    <div className="space-y-6">
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Calendar</h1>
          <p className="text-sm text-slate-400">Monthly overview of your habit completion.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={() => setMonth(month.subtract(1, 'month'))}
            className="rounded-md border border-slate-700 px-2 py-1 text-xs"
          >
            Prev
          </button>
          <span className="text-slate-300">{month.format('MMMM YYYY')}</span>
          <button
            onClick={() => setMonth(month.add(1, 'month'))}
            className="rounded-md border border-slate-700 px-2 py-1 text-xs"
          >
            Next
          </button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="grid grid-cols-7 gap-2 text-center text-xs text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-7 gap-2 text-sm">
            {monthDays.map((d) => {
              const dateStr = d.format('YYYY-MM-DD');
              return (
                <button
                  key={dateStr}
                  onClick={() => openDay(dateStr)}
                  className={`h-14 rounded-lg border text-center text-xs flex flex-col items-center justify-center ${dateColor(
                    dateStr
                  )}`}
                >
                  <span className="font-semibold text-base">{d.date()}</span>
                  <span className="mt-1 text-[10px] opacity-70">
                    {logsByDate.has(dateStr)
                      ? `${logsByDate.get(dateStr).length} logs`
                      : 'No data'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-sm">
          <h2 className="text-sm font-semibold text-slate-300">Day details</h2>
          {!selectedDate && (
            <p className="mt-2 text-xs text-slate-400">Select a day from the calendar.</p>
          )}
          {selectedDate && (
            <>
              <p className="mt-1 text-xs text-slate-400">{selectedDate}</p>
              {selectedLogs.length === 0 ? (
                <p className="mt-2 text-xs text-slate-400">No logs for this day.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {selectedLogs.map((log) => (
                    <li
                      key={log._id}
                      className="flex items-center justify-between rounded-md border border-slate-800 bg-slate-950 px-3 py-2"
                    >
                      <span className="text-xs text-slate-300">
                        {habitById.get(log.habitId)?.name || 'Unknown habit'}
                      </span>
                      <span className="text-xs text-slate-200">Value: {log.value}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
