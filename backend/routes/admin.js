const express = require('express');
const Question = require('../models/Question');
const { protect, adminOnly } = require('../middleware/auth');
const router = express.Router();

router.use(protect, adminOnly);

// List all questions (with answers for admins)
router.get('/questions', async (req, res) => {
  const questions = await Question.find().sort({ createdAt: -1 });
  res.json(questions);
});

// Add question
router.post('/questions', async (req, res) => {
  try {
    const { text, options, correctOptionIndex } = req.body;
    const question = await Question.create({ text, options, correctOptionIndex });
    res.status(201).json(question);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Edit question
router.put('/questions/:id', async (req, res) => {
  try {
    const { text, options, correctOptionIndex } = req.body;
    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      { text, options, correctOptionIndex },
      { new: true, runValidators: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete question
router.delete('/questions/:id', async (req, res) => {
  await Question.findByIdAndDelete(req.params.id);
  res.json({ message: 'Question deleted' });
});

module.exports = router;