import { useState, useEffect } from 'react';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';
import TestEngine from './components/TestEngine';
import ResultView from './components/ResultView';
import AdminPanel from './components/AdminPanel';
import './App.css';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [view, setView] = useState(() => localStorage.getItem('activeView') || 'dashboard');
  const [selectedAttemptId, setSelectedAttemptId] = useState(null);

  useEffect(() => {
    // Persist 'test' view across page reloads so timer resumes seamlessly
    if (view === 'test') localStorage.setItem('activeView', 'test');
    else localStorage.removeItem('activeView');
  }, [view]);

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setView('dashboard');
  };

  if (!user) {
    return (
      <div className="container">
        <Auth onLogin={(u) => { setUser(u); setView('dashboard'); }} />
      </div>
    );
  }

  return (
    <div className="container">
      <header className="topbar">
        <strong className="brand" onClick={() => view !== 'test' && setView('dashboard')}>
          MERN Test Portal
        </strong>
        <div className="topbar-actions">
          {view !== 'test' && user.role === 'admin' && (
            <button
              className="btn secondary"
              onClick={() => setView(view === 'admin' ? 'dashboard' : 'admin')}
            >
              {view === 'admin' ? 'Student View' : 'Admin Panel'}
            </button>
          )}
          <span className="user-email">{user.email}</span>
          {view !== 'test' && (
            <button className="btn danger" onClick={handleLogout}>Logout</button>
          )}
        </div>
      </header>

      <main>
        {view === 'dashboard' && (
          <Dashboard
            onStartTest={() => setView('test')}
            onViewResult={(id) => { setSelectedAttemptId(id); setView('result'); }}
          />
        )}
        {view === 'test' && (
          <TestEngine
            onComplete={(id) => { setSelectedAttemptId(id); setView('result'); }}
          />
        )}
        {view === 'result' && (
          <ResultView
            attemptId={selectedAttemptId}
            onBack={() => setView('dashboard')}
          />
        )}
        {view === 'admin' && user.role === 'admin' && <AdminPanel />}
      </main>
    </div>
  );
}