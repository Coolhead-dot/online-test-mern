const mongoose = require('mongoose');

const attemptSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  // Map of questionId -> selectedOptionIndex (0-3)
  answers: { type: Map, of: Number, default: {} },
  startedAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
  submittedAt: { type: Date },
  timeTakenSeconds: { type: Number },
  score: { type: Number },
  totalQuestions: { type: Number },
  status: { type: String, enum: ['in-progress', 'completed'], default: 'in-progress' }
});

module.exports = mongoose.model('Attempt', attemptSchema);