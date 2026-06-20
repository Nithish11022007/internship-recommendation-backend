import { Worker } from "bullmq";

import { env } from "@/config/env.js";
import { getRedisClient } from "@/config/redis.js";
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

interface RecommendationEmailJobData {
  userId: string;
  userEmail: string;
  resumeId: string;
  resumeFileName: string;
  recommendations: Array<{
    internshipId: string;
    title: string;
    company: string;
    location: string;
    matchScore: number;
    matchedSkills: string[];
    skillGaps: string[];
    learningPaths: string[];
    deadline: string | null;
    sourcePlatform: string | null;
    externalApplyLink: string | null;
  }>;
}

const connection = getRedisClient();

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

const deadlineReminderWorker = new Worker<DeadlineReminderJobData>(
  "deadlineReminderQueue",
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

    console.log(
      `⏰ Reminder email sent to ${userEmail} for job: ${job.name}`,
    );
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

const recommendationEmailWorker = new Worker<RecommendationEmailJobData>(
  "recommendationEmailQueue",
  async (job) => {
    const { userEmail, recommendations } = job.data;

    const subject = "🎯 New internship recommendations are ready";
    const text = `You have ${recommendations.length} new recommendation(s) based on your latest resume.`;

    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `
        <p>${text}</p>
        <ul>
          ${recommendations
            .map(
              (rec) =>
                `<li><strong>${rec.title}</strong> at ${rec.company} (${rec.matchScore}% match)</li>`,
            )
            .join("")}
        </ul>
      `,
    });

    console.log(
      `🎯 Recommendation email sent to ${userEmail} for job: ${job.name}`,
    );
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

for (const worker of [
  emailWorker,
  deadlineReminderWorker,
  recommendationEmailWorker,
]) {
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
  console.log(
    "🔧 BullMQ workers initialized: emailWorker, deadlineReminderWorker, recommendationEmailWorker",
  );
};

export {
  emailWorker,
  deadlineReminderWorker,
  recommendationEmailWorker,
};
