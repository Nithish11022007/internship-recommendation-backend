import { Queue } from "bullmq";

import { getRedisClient } from "@/config/redis.js";

const connection = getRedisClient();

export const recommendationEmailQueue = new Queue("recommendationEmailQueue", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
});

export const deadlineReminderQueue = new Queue("deadlineReminderQueue", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
});

export const emailQueue = new Queue("emailQueue", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
});

export const resumeProcessingQueue = new Queue("resumeProcessingQueue", {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 3000,
    },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 200 },
  },
});

console.log(
  "📬 BullMQ queues initialized: recommendationEmailQueue, deadlineReminderQueue, emailQueue, resumeProcessingQueue",
);
