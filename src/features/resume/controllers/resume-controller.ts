import type { NextFunction, Request, Response } from "express";

import { HTTP_STATUS } from "@/constants/http-status.js";
import { AppError } from "@/utils/app-error.js";

import { uploadResumeSchema } from "../schemas/upload-schema.js";
import { getUserResumes, uploadResume } from "../services/resume-service.js";

export const uploadResumeController = async (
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

    if (!req.file) {
      throw new AppError("No file uploaded", HTTP_STATUS.BAD_REQUEST);
    }

    const validation = uploadResumeSchema.safeParse({
      mimetype: req.file.mimetype,
      size: req.file.size,
      originalname: req.file.originalname,
    });

    if (!validation.success) {
      const message = validation.error.issues
        .map((i) => i.message)
        .join(", ");
      throw new AppError(message, HTTP_STATUS.BAD_REQUEST);
    }

    const resume = await uploadResume(req.user.id, req.file);

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: "Resume uploaded successfully",
      data: resume,
    });
  } catch (error) {
    next(error);
  }
};

export const getUserResumesController = async (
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

    const resumes = await getUserResumes(req.user.id);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: resumes,
    });
  } catch (error) {
    next(error);
  }
};
