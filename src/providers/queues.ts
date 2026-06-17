import { Queue } from "bullmq";

import { getRedisClient } from "@/config/redis.js";

const connection = getRedisClient();

export const reminderQueue = new Queue("reminderQueue", {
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

console.log("📬 BullMQ queues initialized: reminderQueue, emailQueue");
