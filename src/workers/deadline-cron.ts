import cron from "node-cron";

import { prisma } from "@/database/prisma.js";
import { createDeadlineAlertForUsers } from "@/features/alerts/services/alerts-service.js";
import { sendDeadlineReminderEmail } from "@/providers/email.js";
import { deadlineReminderQueue } from "@/providers/queues.js";

const DAYS_AHEAD = 3;

const runDeadlineCheck = async (): Promise<void> => {
  console.log("🕐 [deadline-cron] Running daily deadline check...");

  const now = new Date();
  const windowEnd = new Date();
  windowEnd.setDate(now.getDate() + DAYS_AHEAD);

  // Find internships with a deadline within the next DAYS_AHEAD days
  // that do NOT already have a DeadlineAlert created today
  const internships = await prisma.internship.findMany({
    where: {
      deadline: {
        gte: now,
        lte: windowEnd,
      },
      // Exclude internships that already have an alert sent today
      deadlines: {
        none: {
          createdAt: {
            gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          },
        },
      },
    },
    include: {
      applications: {
        include: {
          user: { select: { id: true, email: true, name: true } },
        },
      },
    },
  });

  if (internships.length === 0) {
    console.log("🕐 [deadline-cron] No upcoming deadlines found.");
    return;
  }

  console.log(
    `🕐 [deadline-cron] Found ${internships.length} internship(s) with upcoming deadlines`,
  );

  for (const internship of internships) {
    const deadline = internship.deadline;

    if (!deadline) {
      console.warn(
        `⚠️ [deadline-cron] Skipping internship without deadline: ${internship.id}`,
      );
      continue;
    }

    const daysLeft = Math.ceil(
      (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );

    // 1. Persist a DeadlineAlert record
    await prisma.deadlineAlert.create({
      data: {
        internshipId: internship.id,
        triggerTime: now,
        sent: false,
      },
    });

    // 2. Create in-app alerts for all applicants
    await createDeadlineAlertForUsers(
      internship.id,
      internship.title,
      internship.company,
      daysLeft,
    );

    // 3. Send email reminders for all applicants directly (non-blocking)
    for (const application of internship.applications) {
      const { user } = application;

      try {
        await deadlineReminderQueue.add(
          `deadline-reminder-${internship.id}-${user.id}`,
          {
            userId: user.id,
            userEmail: user.email,
            internshipTitle: internship.title,
            company: internship.company,
            deadline: deadline.toISOString(),
            daysLeft,
          },
          {
            jobId: `deadline-${internship.id}-${user.id}-${now.toDateString()}`,
          },
        );
      } catch (error) {
        console.error(
          `❌ Failed to queue deadline reminder for ${user.email}:`,
          error,
        );
        await sendDeadlineReminderEmail({
          userEmail: user.email,
          internshipTitle: internship.title,
          company: internship.company,
          deadline: deadline.toISOString(),
          daysLeft,
        }).catch((err) =>
          console.error("❌ Email reminder error:", err),
        );
      }
    }

    // 4. Mark the DeadlineAlert as sent
    await prisma.deadlineAlert.updateMany({
      where: { internshipId: internship.id, sent: false },
      data: { sent: true },
    });

    console.log(
      `✅ [deadline-cron] Processed: ${internship.title} — ${internship.applications.length} applicant(s) notified`,
    );
  }

  console.log("🕐 [deadline-cron] Daily deadline check complete.");
};

/**
 * Schedules the deadline check to run every day at midnight (00:00).
 */
export const initDeadlineCron = (): void => {
  cron.schedule("0 0 * * *", () => {
    runDeadlineCheck().catch((err: Error) => {
      console.error("❌ [deadline-cron] Unhandled error:", err.message);
    });
  });

  console.log("⏰ Deadline cron scheduled: daily at midnight");
};

// Export for manual triggering in tests / dev
export { runDeadlineCheck };
