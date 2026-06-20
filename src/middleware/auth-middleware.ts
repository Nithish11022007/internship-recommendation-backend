import { fromNodeHeaders } from "better-auth/node";
import type { NextFunction, Request, Response } from "express";

import { env } from "@/config/env.js";
import { HTTP_STATUS } from "@/constants/http-status.js";
import { prisma } from "@/database/prisma.js";
import { auth } from "@/providers/auth.js";
import { AppError } from "@/utils/app-error.js";

export const authMiddleware = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      if (env.NODE_ENV === "development") {
        // Fallback to a mock database user in development to allow end-to-end testing
        let devUser = await prisma.user.findFirst();
        if (!devUser) {
          devUser = await prisma.user.create({
            data: {
              email: "dev-candidate@example.com",
              name: "Dev Candidate",
              emailVerified: true,
            },
          });
        }
        req.user = devUser;
        return next();
      }
      throw new AppError("Unauthorized", HTTP_STATUS.UNAUTHORIZED);
    }

    req.user = session.user;

    next();
  } catch (error) {
    next(error);
  }
};
