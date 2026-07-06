import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import morgan from "morgan";

import { env } from "@/config/env.js";
import { HTTP_STATUS } from "@/constants/http-status.js";
import alertsRouter from "@/features/alerts/routes/alerts-routes.js";
import healthRouter from "@/features/health/routes/health-routes.js";
import jobsRouter from "@/features/jobs/routes/jobs-routes.js";
import recommendationsRouter from "@/features/recommendations/routes/recommendations-routes.js";
import resumeRouter from "@/features/resume/routes/resume-routes.js";
import trackerRouter from "@/features/tracker/routes/tracker-routes.js";
import authLocalRouter from "@/features/auth/routes/auth-local-routes.js";
import coursesRouter from "@/features/courses/routes/courses-routes.js";
import scraperRouter from "@/features/scraper/routes/scraper-routes.js";

import { authMiddleware } from "@/middleware/auth-middleware.js";
import { errorMiddleware } from "@/middleware/error-middleware.js";
import { notFoundMiddleware } from "@/middleware/not-found-middleware.js";
import { auth } from "@/providers/auth.js";
import { AppError } from "@/utils/app-error.js";

const app: Express = express();

app.set("trust proxy", true);

app.use(express.json());

app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  }),
);

app.use(helmet());

app.use(morgan("dev"));

app.all("/api/auth/*splat", toNodeHandler(auth));

app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "AI Portfolio Builder API",
    environment: process.env.NODE_ENV,
  });
});

app.get("/test", (_req, res) => {
  res.status(HTTP_STATUS.OK).json({
    success: true,
  });
});

app.get("/error", (_req, _res) => {
  throw new AppError("Test error", 400);
});

app.get("/protected", authMiddleware, (req, res) => {
  res.json({
    success: true,
    message: "Protected route reached",
    user: req.user,
  });
});

app.get("/api/me", authMiddleware, (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

// Feature routers
app.use("/health", healthRouter);
app.use("/api/local-auth", authLocalRouter);
app.use("/api/jobs", jobsRouter);
app.use("/api/resume", resumeRouter);

app.use("/api/tracker", trackerRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api/recommendations", recommendationsRouter);
app.use("/api/courses", coursesRouter);
app.use("/api/scraper", scraperRouter);

app.use(notFoundMiddleware);

app.use(errorMiddleware);

export default app;
