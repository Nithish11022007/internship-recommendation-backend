import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "@/config/env.js";

import { prisma } from "@/database/prisma.js";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,

  baseURL: env.BETTER_AUTH_URL,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
  },

  trustedOrigins: [env.CLIENT_URL, env.BETTER_AUTH_URL],

  advanced: {
    useSecureCookies: env.NODE_ENV === "production",

    defaultCookieAttributes: {
      sameSite: "lax",
      httpOnly: true,
      secure: env.NODE_ENV === "production",
    },
  },
});

export type Auth = typeof auth;
