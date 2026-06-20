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
      throw new AppError("Unauthorized", HTTP_STATUS.UNAUTHORIZED);
    }

const fullUser = await prisma.user.findUnique({
  where: {
    id: session.user.id,
  },
});

if (!fullUser) {
  throw new AppError("Unauthorized", HTTP_STATUS.UNAUTHORIZED);
}

req.user = fullUser;

    next();
  } catch (error) {
    next(error);
  }
};
