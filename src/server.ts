import { env } from "@/config/env.js";
import { verifyEmailConnection } from "@/providers/email.js";
import { initDeadlineCron } from "@/workers/deadline-cron.js";
import { initScraperCron } from "@/workers/scraper-cron.js";
import { initWorkers } from "@/workers/email-worker.js";
import { initResumeWorker } from "@/workers/resume-worker.js";

import app from "./app.js";

app.listen(env.PORT, async () => {
  console.log(`🚀 Server running on port ${env.PORT}`);

  // Initialize daily deadline cron
  initDeadlineCron();

  // Initialize daily scraper cron
  initScraperCron();

  // Start BullMQ email workers
  initWorkers();

  // Start BullMQ resume workers
  initResumeWorker();

  // Verify SMTP connection (non-blocking — only logs)
  await verifyEmailConnection();
});
