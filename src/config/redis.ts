import { Redis } from "ioredis";

import { env } from "@/config/env.js";

let redisClient: Redis | null = null;

export const getRedisClient = (): Redis => {
  if (!redisClient) {
    redisClient = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    redisClient.on("connect", () => {
      console.log("✅ Redis connected");
    });

    redisClient.on("error", (err: Error) => {
      console.error("❌ Redis connection error:", err.message);
    });
  }

  return redisClient;
};
