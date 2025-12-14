import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuth } from './state/AuthContext.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { HabitsPage } from './pages/HabitsPage.jsx';
import { CalendarPage } from './pages/CalendarPage.jsx';
import { AnalyticsPage } from './pages/AnalyticsPage.jsx';
import { WeeklyGridPage } from './pages/WeeklyGridPage.jsx';

function ProtectedRoute({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function Layout({ children }) {
  const { token, logout } = useAuth();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-lg">Goal-Oriented Habit Tracker</span>
          </div>
          {token && (
            <nav className="flex items-center gap-4 text-sm">
              <Link to="/" className="hover:text-emerald-300">Dashboard</Link>
              <Link to="/habits" className="hover:text-emerald-300">Habits</Link>
              <Link to="/calendar" className="hover:text-emerald-300">Calendar</Link>
              <Link to="/analytics" className="hover:text-emerald-300">Analytics</Link>
              <Link to="/weekly-grid" className="hover:text-emerald-300">Weekly Grid</Link>
              <button
                onClick={logout}
                className="ml-2 rounded-md border border-slate-700 px-2 py-1 text-xs hover:bg-slate-800"
              >
                Logout
              </button>
            </nav>
          )}
        </div>
      </header>
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">{children}</main>
    </div>
  );
}

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/habits"
          element={
            <ProtectedRoute>
              <HabitsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <CalendarPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute>
              <AnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/weekly-grid"
          element={
            <ProtectedRoute>
              <WeeklyGridPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}
