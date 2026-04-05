const cron = require('node-cron');
const { processAllMatches } = require('./matchProcessor');

let isRunning = false;

async function runProcessing() {
  if (isRunning) {
    console.log('[Scheduler] Processing already in progress, skipping.');
    return;
  }

  isRunning = true;
  try {
    await processAllMatches();
  } catch (err) {
    console.error('[Scheduler] Error:', err.message);
  } finally {
    isRunning = false;
  }
}

async function startScheduler() {
  console.log('Scheduler started (runs every 1 hour)');

  // Run immediately on startup
  console.log('Running initial match processing on startup...');
  await runProcessing();

  // Then schedule hourly
  cron.schedule('0 * * * *', async () => {
    await runProcessing();
  });
}

module.exports = { startScheduler, runProcessing };
