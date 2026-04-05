require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { startScheduler } = require('./src/scheduler');

const matchesRouter = require('./src/routes/matches');
const teamsRouter = require('./src/routes/teams');
const playersRouter = require('./src/routes/players');
const leaderboardRouter = require('./src/routes/leaderboard');
const adminRouter = require('./src/routes/admin');

const app = express();

app.use(cors({
  origin: '*',
}));
app.use(express.json());

app.get('/api/health', async (req, res) => {
  const mongoStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.status(mongoStatus === 'connected' ? 200 : 503).json({
    status: mongoStatus === 'connected' ? 'ok' : 'degraded',
    uptime: process.uptime(),
    mongo: mongoStatus,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/matches', matchesRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/players', playersRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/admin', adminRouter);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.error('MongoDB connection error:', err));

startScheduler();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
