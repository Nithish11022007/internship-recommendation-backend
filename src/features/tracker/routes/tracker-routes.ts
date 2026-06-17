import { Router } from "express";

import { authMiddleware } from "@/middleware/auth-middleware.js";

import {
  applyController,
  getTrackerController,
  updateStatusController,
} from "../controllers/tracker-controller.js";

const router: Router = Router();

// GET /api/tracker — list authenticated user's applications
router.get("/", authMiddleware, getTrackerController);

// POST /api/tracker/apply — apply to an internship
router.post("/apply", authMiddleware, applyController);

// PATCH /api/tracker/:id/status — update application status
router.patch("/:id/status", authMiddleware, updateStatusController);

export default router;
