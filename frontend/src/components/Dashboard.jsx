import { useState, useEffect } from 'react';
import { apiFetch } from '../api';

export default function Dashboard({ onStartTest, onViewResult }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    apiFetch('/test/history').then(setHistory).catch(console.error);
  }, []);

  return (
    <div className="stack">
      <div className="card hero-card">
        <h2>Ready for your assessment?</h2>
        <p className="muted">10 Multiple Choice Questions • 10 Minutes • Auto-submits on timeout</p>
        <button className="btn primary" onClick={onStartTest}>Start / Resume Test</button>
      </div>

      <div className="card">
        <h3>Past Attempts</h3>
        {history.length === 0 ? (
          <p className="muted">No completed tests yet.</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Score</th>
                  <th>Time Taken</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {history.map(item => (
                  <tr key={item._id}>
                    <td>{new Date(item.submittedAt).toLocaleString()}</td>
                    <td><strong>{item.score} / {item.totalQuestions}</strong></td>
                    <td>{Math.floor(item.timeTakenSeconds / 60)}m {item.timeTakenSeconds % 60}s</td>
                    <td>
                      <button className="btn secondary" onClick={() => onViewResult(item._id)}>
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}