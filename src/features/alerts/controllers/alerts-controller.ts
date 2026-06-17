import type { NextFunction, Request, Response } from "express";
import { z } from "zod";

import { HTTP_STATUS } from "@/constants/http-status.js";

import {
  getUnreadCount,
  getUserAlerts,
  markAlertsAsRead,
} from "../services/alerts-service.js";

const paginationSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export const getAlertsController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const { page, limit } = paginationSchema.parse(req.query);
    const result = await getUserAlerts(req.user.id, page, limit);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const markReadController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const result = await markAlertsAsRead(req.user.id);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: `Marked ${result.updatedCount} alert(s) as read`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const getUnreadCountController = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(HTTP_STATUS.UNAUTHORIZED).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const count = await getUnreadCount(req.user.id);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: { unreadCount: count },
    });
  } catch (error) {
    next(error);
  }
};
