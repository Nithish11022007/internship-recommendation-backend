import { env } from "@/config/env.js";
import { verifyEmailConnection } from "@/providers/email.js";
import { initWorkers } from "@/workers/email-worker.js";
import { initDeadlineCron } from "@/workers/deadline-cron.js";

import app from "./app.js";

app.listen(env.PORT, async () => {
  console.log(`🚀 Server running on port ${env.PORT}`);

  // Initialize BullMQ workers
  initWorkers();

  // Initialize daily deadline cron
  initDeadlineCron();

  // Verify SMTP connection (non-blocking — only logs)
  await verifyEmailConnection();
});
