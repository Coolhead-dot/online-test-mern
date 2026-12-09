import { useState, useEffect } from 'react';
import { apiFetch } from '../api';

export default function AdminPanel() {
  const [questions, setQuestions] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctOptionIndex, setCorrectOptionIndex] = useState(0);

  const loadQuestions = async () => {
    const data = await apiFetch('/admin/questions');
    setQuestions(data);
  };

  useEffect(() => { loadQuestions(); }, []);

  const resetForm = () => {
    setEditingId(null);
    setText('');
    setOptions(['', '', '', '']);
    setCorrectOptionIndex(0);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = { text, options, correctOptionIndex: Number(correctOptionIndex) };
    if (editingId) {
      await apiFetch(`/admin/questions/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/admin/questions', { method: 'POST', body: JSON.stringify(payload) });
    }
    resetForm();
    loadQuestions();
  };

  const handleEdit = (q) => {
    setEditingId(q._id);
    setText(q.text);
    setOptions([...q.options]);
    setCorrectOptionIndex(q.correctOptionIndex);
  };

  const handleDelete = async (id) => {
    await apiFetch(`/admin/questions/${id}`, { method: 'DELETE' });
    loadQuestions();
  };

  return (
    <div className="stack">
      <div className="card">
        <h3>{editingId ? 'Edit Question' : 'Add New MCQ'}</h3>
        <form onSubmit={handleSave} className="stack">
          <input
            type="text"
            placeholder="Question text"
            value={text}
            onChange={e => setText(e.target.value)}
            required
          />
          {options.map((opt, idx) => (
            <div key={idx} className="option-input-row">
              <input
                type="radio"
                name="correctOpt"
                checked={Number(correctOptionIndex) === idx}
                onChange={() => setCorrectOptionIndex(idx)}
              />
              <input
                type="text"
                placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                value={opt}
                onChange={e => {
                  const copy = [...options];
                  copy[idx] = e.target.value;
                  setOptions(copy);
                }}
                required
              />
            </div>
          ))}
          <div className="row">
            <button type="submit" className="btn primary">
              {editingId ? 'Update Question' : 'Add Question'}
            </button>
            {editingId && <button type="button" className="btn secondary" onClick={resetForm}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="card">
        <h3>Question Bank ({questions.length})</h3>
        {questions.map((q, idx) => (
          <div key={q._id} className="admin-q-item">
            <div>
              <strong>{idx + 1}. {q.text}</strong>
              <p className="muted">Correct: {q.options[q.correctOptionIndex]}</p>
            </div>
            <div className="row">
              <button className="btn secondary" onClick={() => handleEdit(q)}>Edit</button>
              <button className="btn danger" onClick={() => handleDelete(q._id)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}