import type { NextFunction, Request, Response } from "express";

import { HTTP_STATUS } from "@/constants/http-status.js";

import { AppError } from "@/utils/app-error.js";

export const errorMiddleware = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;

  let message = "Internal Server Error";

  if (error instanceof AppError) {
    statusCode = error.statusCode;

    message = error.message;
  } else {
    console.error("Unexpected error:", error);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};
