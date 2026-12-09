import { useState, useEffect } from 'react';
import { apiFetch } from '../api';

export default function ResultView({ attemptId, onBack }) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch(`/test/${attemptId}/result`)
      .then(setResult)
      .catch(err => setError(err.message));
  }, [attemptId]);

  if (error) return <div className="card alert error">{error}</div>;
  if (!result) return <div className="card">Calculating results...</div>;

  const wrongCount = result.totalQuestions - result.score;

  return (
    <div className="stack">
      <div className="card summary-banner">
        <h2>Test Results</h2>
        <div className="stats-grid">
          <div className="stat-box">
            <strong>{result.score} / {result.totalQuestions}</strong>
            <span>Score</span>
          </div>
          <div className="stat-box correct">
            <strong>{result.score}</strong>
            <span>Right</span>
          </div>
          <div className="stat-box wrong">
            <strong>{wrongCount}</strong>
            <span>Wrong / Unanswered</span>
          </div>
          <div className="stat-box">
            <strong>{Math.floor(result.timeTakenSeconds / 60)}m {result.timeTakenSeconds % 60}s</strong>
            <span>Time Taken</span>
          </div>
        </div>
        <button className="btn primary" onClick={onBack}>Back to Dashboard</button>
      </div>

      {result.breakdown.map((item, idx) => (
        <div key={item._id} className={`card review-card ${item.isCorrect ? 'border-green' : 'border-red'}`}>
          <h4>Q{idx + 1}. {item.text}</h4>
          <ul className="review-options">
            {item.options.map((opt, oIdx) => {
              const isCorrectOpt = oIdx === item.correctOptionIndex;
              const isUserChoice = oIdx === item.userAnswer;
              let badge = '';
              if (isCorrectOpt) badge = ' ✓ Correct Answer';
              else if (isUserChoice) badge = ' ✗ Your Answer';

              return (
                <li
                  key={oIdx}
                  className={`${isCorrectOpt ? 'text-green' : ''} ${isUserChoice && !isCorrectOpt ? 'text-red' : ''}`}
                >
                  {String.fromCharCode(65 + oIdx)}. {opt} <strong>{badge}</strong>
                </li>
              );
            })}
          </ul>
          {item.userAnswer === null && <p className="muted">Not answered</p>}
        </div>
      ))}
    </div>
  );
}