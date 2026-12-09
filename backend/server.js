require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const testRoutes = require('./routes/test');
const adminRoutes = require('./routes/admin');
const Question = require('./models/Question');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/test', testRoutes);
app.use('/api/admin', adminRoutes);

// Seed 12 sample questions automatically if DB is empty
async function seedQuestions() {
  const count = await Question.countDocuments();
  if (count === 0) {
    await Question.insertMany([
      { text: 'Which HTTP status code indicates a resource was successfully created?', options: ['200', '201', '204', '400'], correctOptionIndex: 1 },
      { text: 'In MongoDB, which operator selects documents where a field value is in a specified array?', options: ['$all', '$in', '$elemMatch', '$exists'], correctOptionIndex: 1 },
      { text: 'Which React hook runs after every render by default?', options: ['useMemo', 'useCallback', 'useEffect', 'useRef'], correctOptionIndex: 2 },
      { text: 'What is the default port for MongoDB?', options: ['3000', '5432', '27017', '6379'], correctOptionIndex: 2 },
      { text: 'Which Node.js module is used to work with file paths?', options: ['fs', 'url', 'path', 'os'], correctOptionIndex: 2 },
      { text: 'In Express.js, what does next() do inside middleware?', options: ['Terminates the request', 'Passes control to the next middleware', 'Sends a JSON response', 'Restarts the server'], correctOptionIndex: 1 },
      { text: 'Which SQL/NoSQL concept prevents duplicate entries on a field?', options: ['Projection', 'Unique Index', 'Aggregation', 'Sharding'], correctOptionIndex: 1 },
      { text: 'Which CSS property creates a flexible container?', options: ['display: block', 'display: grid', 'display: flex', 'position: relative'], correctOptionIndex: 2 },
      { text: 'What does JWT stand for?', options: ['Java Web Token', 'JSON Web Token', 'JavaScript Worker Thread', 'Joined Web Transfer'], correctOptionIndex: 1 },
      { text: 'Which HTTP method is idempotent and replaces an entire resource?', options: ['POST', 'PATCH', 'PUT', 'CONNECT'], correctOptionIndex: 2 },
      { text: 'Which array method returns a new array without mutating the original?', options: ['splice()', 'sort()', 'map()', 'reverse()'], correctOptionIndex: 2 },
      { text: 'In bcrypt, what does the salt rounds parameter control?', options: ['Token expiration', 'Hashing computational cost', 'Password length', 'Database timeout'], correctOptionIndex: 1 }
    ]);
    console.log('Seeded initial questions');
  }
}

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/online_test_app';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('MongoDB connected');
    await seedQuestions();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch(err => console.error(err));