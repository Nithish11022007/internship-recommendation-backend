import { Worker } from "bullmq";

import { getRedisClient } from "@/config/redis.js";
import { env } from "@/config/env.js";
import { emailTransporter } from "@/providers/email.js";

import type { StatusChangeJobData } from "@/features/tracker/types/tracker.types.js";

interface DeadlineReminderJobData {
  userId: string;
  userEmail: string;
  internshipTitle: string;
  company: string;
  deadline: string;
  daysLeft: number;
}

const connection = getRedisClient();

// ─── Email Queue Worker ────────────────────────────────────────────────────────
const emailWorker = new Worker<StatusChangeJobData>(
  "emailQueue",
  async (job) => {
    const {
      internshipTitle,
      userEmail,
      oldStatus,
      newStatus,
    } = job.data;

    const isNewApplication = oldStatus === newStatus && newStatus === "APPLIED";

    const subject = isNewApplication
      ? `✅ Application submitted — ${internshipTitle}`
      : `📋 Application status update — ${internshipTitle}`;

    const text = isNewApplication
      ? `You have successfully applied to ${internshipTitle}. We'll notify you when your status changes.`
      : `Your application for ${internshipTitle} has moved from ${oldStatus} → ${newStatus}.`;

    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `<p>${text}</p>`,
    });

    console.log(`📧 Email sent to ${userEmail} for job: ${job.name}`);
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

// ─── Reminder Queue Worker ─────────────────────────────────────────────────────
const reminderWorker = new Worker<DeadlineReminderJobData>(
  "reminderQueue",
  async (job) => {
    const {
      userEmail,
      internshipTitle,
      company,
      deadline,
      daysLeft,
    } = job.data;

    const subject = `⏰ Deadline reminder — ${internshipTitle} (${daysLeft} day${daysLeft === 1 ? "" : "s"} left)`;

    const text = `The application deadline for ${internshipTitle} at ${company} is on ${new Date(deadline).toLocaleDateString("en-US", { dateStyle: "full" })}. That's only ${daysLeft} day${daysLeft === 1 ? "" : "s"} away!`;

    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `<p>${text}</p><p><strong>Don't miss out — apply before the deadline.</strong></p>`,
    });

    console.log(`⏰ Reminder email sent to ${userEmail} for job: ${job.name}`);
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

// ─── Event handlers ────────────────────────────────────────────────────────────
for (const worker of [emailWorker, reminderWorker]) {
  worker.on("completed", (job) => {
    console.log(`✅ Worker job completed: [${worker.name}] ${job.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(
      `❌ Worker job failed: [${worker.name}] ${job?.id} — ${err.message}`,
    );
  });
}

export const initWorkers = (): void => {
  console.log("🔧 BullMQ workers initialized: emailWorker, reminderWorker");
};

export { emailWorker, reminderWorker };
