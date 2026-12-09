const express = require('express');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const { protect } = require('../middleware/auth');
const router = express.Router();

const TEST_DURATION_MS = 10 * 60 * 1000; // 10 minutes

// Helper to grade and finalize an attempt atomically
async function finalizeAttempt(attempt, incomingAnswers = null) {
  if (incomingAnswers) {
    for (const [qId, optIdx] of Object.entries(incomingAnswers)) {
      if (optIdx !== null && optIdx !== undefined) {
        attempt.answers.set(qId, Number(optIdx));
      }
    }
  }

  const fullQuestions = await Question.find({ _id: { $in: attempt.questions } });
  let score = 0;

  fullQuestions.forEach((q) => {
    const userAns = attempt.answers.get(q._id.toString());
    if (userAns !== undefined && userAns === q.correctOptionIndex) {
      score += 1;
    }
  });

  const now = new Date();
  const effectiveEnd = now > attempt.expiresAt ? attempt.expiresAt : now;
  const timeTakenSeconds = Math.max(1, Math.round((effectiveEnd - attempt.startedAt) / 1000));

  // Atomic update prevents double submission race conditions
  const updated = await Attempt.findOneAndUpdate(
    { _id: attempt._id, status: 'in-progress' },
    {
      $set: {
        answers: attempt.answers,
        status: 'completed',
        submittedAt: effectiveEnd,
        timeTakenSeconds,
        score,
        totalQuestions: attempt.questions.length
      }
    },
    { new: true }
  );

  return updated;
}

// Start a new test OR resume an active unexpired test
router.post('/start', protect, async (req, res) => {
  try {
    let activeAttempt = await Attempt.findOne({ user: req.user._id, status: 'in-progress' });

    if (activeAttempt) {
      // If active test already expired while browser was closed, auto-submit it first
      if (new Date() >= activeAttempt.expiresAt) {
        await finalizeAttempt(activeAttempt);
        activeAttempt = null;
      } else {
        // Resume existing attempt without exposing correctOptionIndex
        const questions = await Question.find({ _id: { $in: activeAttempt.questions } })
          .select('-correctOptionIndex -__v');
        // Preserve original question order
        const orderedQuestions = activeAttempt.questions.map(id =>
          questions.find(q => q._id.toString() === id.toString())
        );

        return res.json({
          attemptId: activeAttempt._id,
          expiresAt: activeAttempt.expiresAt,
          savedAnswers: Object.fromEntries(activeAttempt.answers),
          questions: orderedQuestions
        });
      }
    }

    // Sample 10 random MCQs, strictly omitting correctOptionIndex
    const sampled = await Question.aggregate([
      { $sample: { size: 10 } },
      { $project: { correctOptionIndex: 0, __v: 0 } }
    ]);

    if (sampled.length < 1) {
      return res.status(400).json({ message: 'No questions available in database.' });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + TEST_DURATION_MS);

    const newAttempt = await Attempt.create({
      user: req.user._id,
      questions: sampled.map(q => q._id),
      startedAt: now,
      expiresAt
    });

    res.status(201).json({
      attemptId: newAttempt._id,
      expiresAt: newAttempt.expiresAt,
      savedAnswers: {},
      questions: sampled
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Auto-save progress on option click so page reloads retain selected answers
router.patch('/:attemptId/progress', protect, async (req, res) => {
  try {
    const { questionId, optionIndex } = req.body;
    const attempt = await Attempt.findOne({ _id: req.params.attemptId, user: req.user._id });

    if (!attempt || attempt.status !== 'in-progress') {
      return res.status(400).json({ message: 'Test is no longer active' });
    }
    if (new Date() > attempt.expiresAt) {
      await finalizeAttempt(attempt);
      return res.status(400).json({ message: 'Time expired. Test auto-submitted.' });
    }

    attempt.answers.set(questionId, Number(optionIndex));
    await attempt.save();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit test (Strictly once)
router.post('/:attemptId/submit', protect, async (req, res) => {
  try {
    const attempt = await Attempt.findOne({ _id: req.params.attemptId, user: req.user._id });
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    if (attempt.status === 'completed') {
      return res.status(409).json({ message: 'Test has already been submitted.' });
    }

    const finalized = await finalizeAttempt(attempt, req.body.answers);
    if (!finalized) {
      return res.status(409).json({ message: 'Duplicate submission blocked.' });
    }

    res.json({ attemptId: finalized._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get detailed result ONLY after status === 'completed'
router.get('/:attemptId/result', protect, async (req, res) => {
  try {
    const attempt = await Attempt.findOne({ _id: req.params.attemptId, user: req.user._id });
    if (!attempt) return res.status(404).json({ message: 'Attempt not found' });

    if (attempt.status !== 'completed') {
      return res.status(403).json({ message: 'Answers cannot be viewed before submission.' });
    }

    const questions = await Question.find({ _id: { $in: attempt.questions } });
    const breakdown = attempt.questions.map(qId => {
      const q = questions.find(item => item._id.toString() === qId.toString());
      const userAnswer = attempt.answers.get(qId.toString()) ?? null;
      return {
        _id: q._id,
        text: q.text,
        options: q.options,
        userAnswer,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect: userAnswer === q.correctOptionIndex
      };
    });

    res.json({
      score: attempt.score,
      totalQuestions: attempt.totalQuestions,
      timeTakenSeconds: attempt.timeTakenSeconds,
      submittedAt: attempt.submittedAt,
      breakdown
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get user's past attempt history
router.get('/history', protect, async (req, res) => {
  try {
    // Auto-close any stale expired attempts before returning history
    const stale = await Attempt.find({
      user: req.user._id,
      status: 'in-progress',
      expiresAt: { $lte: new Date() }
    });
    for (const item of stale) {
      await finalizeAttempt(item);
    }

    const history = await Attempt.find({ user: req.user._id, status: 'completed' })
      .select('score totalQuestions timeTakenSeconds submittedAt')
      .sort({ submittedAt: -1 });

    res.json(history);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;