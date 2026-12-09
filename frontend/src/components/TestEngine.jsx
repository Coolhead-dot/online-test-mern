import { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch } from '../api';

export default function TestEngine({ onComplete }) {
  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  const submitTest = useCallback(async (idToSubmit) => {
    const targetId = idToSubmit || attemptId;
    if (!targetId || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);

    try {
      const res = await apiFetch(`/test/${targetId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: answersRef.current })
      });
      onComplete(res.attemptId);
    } catch (err) {
      // If already auto-submitted on server, still navigate to result
      onComplete(targetId);
    }
  }, [attemptId, onComplete]);

  // Load or resume active test on mount
  useEffect(() => {
    let timerInterval;
    (async () => {
      try {
        const data = await apiFetch('/test/start', { method: 'POST' });
        setAttemptId(data.attemptId);
        setQuestions(data.questions);
        setAnswers(data.savedAnswers || {});

        const expiryTime = new Date(data.expiresAt).getTime();

        const updateClock = () => {
          const remaining = Math.max(0, Math.floor((expiryTime - Date.now()) / 1000));
          setSecondsLeft(remaining);
          if (remaining <= 0) {
            clearInterval(timerInterval);
            submitTest(data.attemptId);
          }
        };

        updateClock();
        timerInterval = setInterval(updateClock, 1000);
      } catch (err) {
        setError(err.message);
      }
    })();

    return () => clearInterval(timerInterval);
  }, [submitTest]);

  const handleSelectOption = async (optionIdx) => {
    const qId = questions[currentIndex]._id;
    setAnswers(prev => ({ ...prev, [qId]: optionIdx }));

    // Persist immediately so refreshing never loses answers
    try {
      await apiFetch(`/test/${attemptId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ questionId: qId, optionIndex: optionIdx })
      });
    } catch (_) {
      // Handled on final submit
    }
  };

  if (error) return <div className="card alert error">{error}</div>;
  if (!questions.length) return <div className="card">Loading assessment...</div>;

  const currentQ = questions[currentIndex];
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="test-layout">
      <div className="card question-area">
        <div className="test-header">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span className={`timer ${secondsLeft < 60 ? 'danger' : ''}`}>
            Time Left: {mins}:{secs}
          </span>
        </div>

        <h3 className="question-text">{currentQ.text}</h3>

        <div className="options-list">
          {currentQ.options.map((opt, idx) => {
            const isSelected = answers[currentQ._id] === idx;
            return (
              <button
                key={idx}
                className={`option-btn ${isSelected ? 'selected' : ''}`}
                onClick={() => handleSelectOption(idx)}
              >
                <span className="opt-letter">{String.fromCharCode(65 + idx)}.</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>

        <div className="nav-controls">
          <button
            className="btn secondary"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex(i => i - 1)}
          >
            Previous
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              className="btn primary"
              onClick={() => setCurrentIndex(i => i + 1)}
            >
              Next
            </button>
          ) : (
            <button
              className="btn success"
              disabled={submitting}
              onClick={() => submitTest()}
            >
              {submitting ? 'Submitting...' : 'Submit Test'}
            </button>
          )}
        </div>
      </div>

      <div className="card palette-area">
        <h4>Question Navigator</h4>
        <p className="muted">{answeredCount} / {questions.length} Answered</p>
        <div className="palette-grid">
          {questions.map((q, idx) => {
            const isAnswered = answers[q._id] !== undefined;
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q._id}
                className={`palette-btn ${isAnswered ? 'answered' : 'unanswered'} ${isCurrent ? 'active' : ''}`}
                onClick={() => setCurrentIndex(idx)}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
        <div className="legend">
          <span><i className="dot answered"></i> Answered</span>
          <span><i className="dot unanswered"></i> Unanswered</span>
        </div>
        <button
          className="btn success full-width"
          disabled={submitting}
          onClick={() => submitTest()}
        >
          Finish & Submit
        </button>
      </div>
    </div>
  );
}