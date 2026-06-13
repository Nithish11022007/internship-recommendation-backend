import "dotenv/config";

import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]),

  PORT: z.coerce.number(),

  DATABASE_URL: z.url(),

  BETTER_AUTH_SECRET: z.string().min(32),

  BETTER_AUTH_URL: z.url(),

  //   OPENAI_API_KEY:
  //     z.string(),

  //   GROQ_API_KEY:
  //     z.string(),

  //   OPENAI_MODEL:
  //     z.string(),

  CLIENT_URL: z.url(),

  //   MAX_FILE_SIZE:
  //     z.coerce.number(),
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
