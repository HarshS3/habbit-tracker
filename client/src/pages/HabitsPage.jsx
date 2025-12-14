import { useEffect, useState } from 'react';
import { api, setAuthToken } from '../utils/api.js';
import { useAuth } from '../state/AuthContext.jsx';
import { useToast } from '../state/ToastContext.jsx';

export function HabitsPage() {
  const { token } = useAuth();
  const [habits, setHabits] = useState([]);
  const [form, setForm] = useState({
    name: '',
    type: 'binary',
    targetValue: '',
    weight: 3,
    category: '',
    color: '#22c55e',
    note: '',
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState('all');
  const [sortBy, setSortBy] = useState('created');

  useEffect(() => {
    setAuthToken(token);
  }, [token]);

  async function loadHabits() {
    setLoading(true);
    try {
      const res = await api.get('/habits');
      setHabits(res.data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHabits();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError(null);
    try {
      await api.post('/habits', {
        name: form.name,
        type: form.type,
        targetValue: form.type === 'numeric' ? Number(form.targetValue) : undefined,
        weight: Number(form.weight),
        category: form.category || undefined,
        color: form.color || undefined,
        note: form.note || undefined,
        difficulty: Number(form.difficulty) || undefined,
        tags: form.tags
          ? form.tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : undefined,
        icon: form.icon || undefined,
      });
      setForm({
        name: '',
        type: 'binary',
        targetValue: '',
        weight: 3,
        category: '',
        color: '#22c55e',
        note: '',
        difficulty: 3,
        tags: '',
        icon: '⭐',
      });
      await loadHabits();
    } catch (err) {
      console.error(err);
      setError('Failed to create habit');
    }
  }

  const { addToast } = useToast();

  async function seedSampleHabits() {
    try {
      await api.post('/habits/seed-defaults');
      await loadHabits();
      addToast({ type: 'success', message: 'Sample habits created' });
    } catch (err) {
      console.error(err);
    }
  }

  async function softDelete(id) {
    await api.delete(`/habits/${id}`);
    await loadHabits();
  }

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold">Habits</h1>
        <p className="text-sm text-slate-400">Create and manage your daily habits. Use colors, icons and categories to keep things organized.</p>
      </section>

      <section className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4"
        >
          <h2 className="text-sm font-semibold text-slate-300">New Habit</h2>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            >
              <option value="binary">Binary (Done / Not Done)</option>
              <option value="numeric">Numeric (minutes, reps)</option>
            </select>
          </div>
          {form.type === 'numeric' && (
            <div className="space-y-1 text-sm">
              <label className="block text-slate-300">Target Value</label>
              <input
                type="number"
                value={form.targetValue}
                onChange={(e) => setForm({ ...form, targetValue: e.target.value })}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
              />
            </div>
          )}
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Difficulty (1-5)</label>
            <input
              type="number"
              min={1}
              max={5}
              value={form.difficulty ?? 3}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Category (optional)</label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Health, Study, Finance, ..."
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Color</label>
            <input
              type="color"
              value={form.color}
              onChange={(e) => setForm({ ...form, color: e.target.value })}
              className="h-9 w-16 cursor-pointer rounded-md border border-slate-700 bg-slate-950"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Note (optional)</label>
            <textarea
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              rows={2}
              placeholder="Short description, when/why you do this habit."
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Tags (comma separated)</label>
            <input
              type="text"
              value={form.tags || ''}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="morning, workout, deep work"
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Icon</label>
            <select
              value={form.icon || '⭐'}
              onChange={(e) => setForm({ ...form, icon: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            >
              <option value="⭐">⭐ Star</option>
              <option value="🔥">🔥 Fire</option>
              <option value="📚">📚 Study</option>
              <option value="💪">💪 Workout</option>
              <option value="💤">💤 Sleep</option>
            </select>
          </div>
          <div className="space-y-1 text-sm">
            <label className="block text-slate-300">Weight (1-5)</label>
            <input
              type="number"
              min={1}
              max={5}
              value={form.weight}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </div>
          <button
            type="submit"
            className="mt-2 w-full rounded-md bg-emerald-500 px-3 py-2 text-sm font-medium text-slate-950 hover:bg-emerald-400"
          >
            Create Habit
          </button>
        </form>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-300">Your Habits</h2>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
              >
                <option value="all">All categories</option>
                {Array.from(new Set(habits.map((h) => h.category).filter(Boolean))).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1"
              >
                <option value="created">Sort: Created</option>
                <option value="weight-desc">Sort: Weight high→low</option>
                <option value="name-asc">Sort: Name A→Z</option>
              </select>
            </div>
          </div>
          {loading && (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 w-full animate-pulse rounded-lg border border-slate-800 bg-slate-900/60"
                />
              ))}
            </div>
          )}
          {!loading && habits.length === 0 && (
            <div className="space-y-2 text-sm text-slate-400">
              <p>No habits yet. Use the form on the left, or:</p>
              <button
                type="button"
                onClick={seedSampleHabits}
                className="rounded-md border border-emerald-500/60 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-200 hover:bg-emerald-500/20"
              >
                Create sample habits for me
              </button>
            </div>
          )}
          {!loading &&
            habits
              .filter((habit) => (filterCategory === 'all' ? true : habit.category === filterCategory))
              .slice()
              .sort((a, b) => {
                if (sortBy === 'weight-desc') return (b.weight || 0) - (a.weight || 0);
                if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
                return 0;
              })
              .map((habit) => (
              <div
                key={habit._id}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm"
              >
                <div className="flex items-start gap-3">
                  <div
                    className="mt-1 h-3 w-3 rounded-full border border-slate-700"
                    style={{ backgroundColor: habit.color || '#22c55e' }}
                  />
                  <div>
                  <p className="font-medium flex items-center gap-1">
                    <span>{habit.icon || '⭐'}</span>
                    <span>{habit.name}</span>
                  </p>
                    <p className="text-xs text-slate-400">
                      {habit.type === 'binary' ? 'Binary' : 'Numeric'} · Weight {habit.weight}
                      {habit.type === 'numeric' && habit.targetValue
                        ? ` · Target ${habit.targetValue}`
                        : ''}
                    {habit.category ? ` · ${habit.category}` : ''}
                    {habit.difficulty ? ` · Difficulty ${habit.difficulty}/5` : ''}
                    </p>
                    {habit.note && (
                      <p className="mt-1 text-[11px] text-slate-500 line-clamp-2">{habit.note}</p>
                    )}
                  {habit.tags && habit.tags.length > 0 && (
                    <p className="mt-1 text-[10px] text-slate-500">
                      Tags: {habit.tags.join(', ')}
                    </p>
                  )}
                  </div>
                </div>
                <button
                  onClick={() => softDelete(habit._id)}
                  className="text-xs text-red-300 hover:text-red-200"
                >
                  Delete
                </button>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
