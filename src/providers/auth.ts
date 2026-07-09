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

  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },

  trustedOrigins: [
    env.CLIENT_URL,
    env.BETTER_AUTH_URL,
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175"
  ],

  advanced: {
    useSecureCookies: env.NODE_ENV === "production",
    trustedProxyHeaders: true,
    disableOriginCheck: true,

    defaultCookieAttributes: {
      sameSite: "lax",
      httpOnly: true,
      secure: env.NODE_ENV === "production",
    },
  },
});

export type Auth = typeof auth;
