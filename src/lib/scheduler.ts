import cron from "node-cron";
import { processAllMatches } from "./matchProcessor";

let isRunning = false;

async function runProcessing() {
  if (isRunning) {
    console.log("[Scheduler] Processing already in progress, skipping.");
    return;
  }
  isRunning = true;
  try {
    await processAllMatches();
  } catch (err: unknown) {
    console.error("[Scheduler] Error:", err instanceof Error ? err.message : err);
  } finally {
    isRunning = false;
  }
}

export async function startScheduler() {
  console.log("Scheduler started (runs every 1 hour)");
  console.log("Running initial match processing on startup...");
  await runProcessing();

  cron.schedule("0 * * * *", async () => {
    await runProcessing();
  });
}
