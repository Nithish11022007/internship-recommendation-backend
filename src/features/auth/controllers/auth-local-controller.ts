import type { NextFunction, Request, Response } from "express";
import crypto from "crypto";
import { prisma } from "@/database/prisma.js";
import { HTTP_STATUS } from "@/constants/http-status.js";
import { AppError } from "@/utils/app-error.js";
import { env } from "@/config/env.js";

// Helper to manually parse cookies from headers since cookie-parser might not be active
const getCookieValue = (req: Request, name: string): string | undefined => {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return undefined;
  const match = cookieHeader.match(new RegExp("(^|;)\\s*" + name + "\\s*=\\s*([^;]+)"));
  return match ? decodeURIComponent(match[2]) : undefined;
};

export const loginController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { email, name } = req.body;

    if (!email || typeof email !== "string") {
      throw new AppError("Email is required", HTTP_STATUS.BAD_REQUEST);
    }

    // 1. Find or create user
    let user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: name || email.split("@")[0] || "Candidate",
          emailVerified: true,
        },
      });
    }

    // 2. Create standard better-auth database session record
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await prisma.session.create({
      data: {
        id: crypto.randomUUID(),
        token,
        userId: user.id,
        expiresAt,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // 3. Set cookie matching better-auth's expected session_token cookie
    const isProduction = process.env.NODE_ENV === "production";
    res.cookie("better-auth.session_token", token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      expires: expiresAt,
    });

    res.status(HTTP_STATUS.OK).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const logoutController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const token =
      getCookieValue(req, "better-auth.session_token") ||
      req.headers.authorization?.split(" ")[1];

    if (token) {
      // Delete session record from db
      await prisma.session.deleteMany({
        where: { token },
      });
    }

    // Clear session cookie
    res.clearCookie("better-auth.session_token");

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const googleStatusController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID || env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || env.GOOGLE_CLIENT_SECRET;
    const isConfigured = 
      !!clientId && 
      !!clientSecret && 
      clientId !== "mock-google-client-id" && 
      clientSecret !== "mock-google-client-secret" &&
      clientId.trim().length > 0;

    res.status(HTTP_STATUS.OK).json({
      success: true,
      configured: isConfigured,
    });
  } catch (error) {
    next(error);
  }
};
