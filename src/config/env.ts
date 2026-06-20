import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]),

  PORT: z.coerce.number(),

  DATABASE_URL: z.url(),

  BETTER_AUTH_SECRET: z.string().min(32),

  BETTER_AUTH_URL: z.url(),

  CLIENT_URL: z.url(),

  // SMTP — Nodemailer
  SMTP_HOST: z.string().trim().min(1),

  SMTP_PORT: z.coerce.number().default(587),

  SMTP_USER: z.string().trim().min(1),

  SMTP_PASS: z.string().trim().min(1),

  SMTP_FROM: z.string().trim().email(),

  REDIS_URL: z.string().trim().min(1).default("redis://localhost:6379"),

  GEMINI_API_KEY: z.string().trim().min(1).optional().default(""),

  GROQ_API_KEY: z.string().trim().min(1).optional().default(""),

  GOOGLE_CLIENT_ID: z.string().optional().default("mock-google-client-id"),

  GOOGLE_CLIENT_SECRET: z.string().optional().default("mock-google-client-secret"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error(
    "❌ Invalid environment variables ,  please check your .env file and ensure all required variables are set correctly.",
  );

  console.error(parsedEnv.error.format());

  process.exit(1);
}

export const env = parsedEnv.data;
