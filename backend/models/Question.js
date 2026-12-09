const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  text: { type: String, required: true },
  options: {
    type: [String],
    validate: [arr => arr.length === 4, 'Exactly 4 options are required']
  },
  correctOptionIndex: { type: Number, required: true, min: 0, max: 3 }
}, { timestamps: true });

module.exports = mongoose.model('Question', questionSchema);