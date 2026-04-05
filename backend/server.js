require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const { startScheduler } = require('./src/scheduler');

const matchesRouter = require('./src/routes/matches');
const teamsRouter = require('./src/routes/teams');
const playersRouter = require('./src/routes/players');
const leaderboardRouter = require('./src/routes/leaderboard');
const adminRouter = require('./src/routes/admin');

const app = express();

app.use(cors());
app.use(express.json());

app.use('/api/matches', matchesRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/players', playersRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/admin', adminRouter);

// Serve frontend build in production
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
app.use(express.static(frontendDist));
app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDist, 'index.html'));
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

startScheduler();

const PORT = process.env.PORT || 5050;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
