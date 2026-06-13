import type { NextFunction, Request, Response } from "express";

import { HTTP_STATUS } from "@/constants/http-status.js";
import { AppError } from "@/utils/app-error.js";

export const notFoundMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  next(
    new AppError(`Route not found: ${req.originalUrl}`, HTTP_STATUS.NOT_FOUND),
  );
};
