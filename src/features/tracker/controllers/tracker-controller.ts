import type { NextFunction, Request, Response } from "express";

import { HTTP_STATUS } from "@/constants/http-status.js";
import { AppError } from "@/utils/app-error.js";

import {
  applySchema,
  trackerIdParamSchema,
  updateStatusSchema,
} from "../schemas/tracker-schema.js";
import {
  applyToInternship,
  getUserApplications,
  updateApplicationStatus,
} from "../services/tracker-service.js";

export const getTrackerController = async (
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

    const applications = await getUserApplications(req.user.id);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: applications,
    });
  } catch (error) {
    next(error);
  }
};

export const applyController = async (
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

    const parsed = applySchema.safeParse(req.body);

    if (!parsed.success) {
      const message = parsed.error.issues.map((i) => i.message).join(", ");
      throw new AppError(message, HTTP_STATUS.BAD_REQUEST);
    }

    const tracker = await applyToInternship(
      req.user.id,
      parsed.data.internshipId,
      req.user.email,
    );

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: "Application submitted",
      data: tracker,
    });
  } catch (error) {
    next(error);
  }
};

export const updateStatusController = async (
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

    const paramParsed = trackerIdParamSchema.safeParse(req.params);

    if (!paramParsed.success) {
      throw new AppError("Invalid tracker ID", HTTP_STATUS.BAD_REQUEST);
    }

    const bodyParsed = updateStatusSchema.safeParse(req.body);

    if (!bodyParsed.success) {
      const message = bodyParsed.error.issues.map((i) => i.message).join(", ");
      throw new AppError(message, HTTP_STATUS.BAD_REQUEST);
    }

    const updated = await updateApplicationStatus(
      req.user.id,
      paramParsed.data.id,
      bodyParsed.data.status,
      req.user.email,
    );

    res.status(HTTP_STATUS.OK).json({
      success: true,
      message: "Status updated",
      data: updated,
    });
  } catch (error) {
    next(error);
  }
};
