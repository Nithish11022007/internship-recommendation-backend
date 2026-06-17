import { Router } from "express";

import { authMiddleware } from "@/middleware/auth-middleware.js";

import {
  getAlertsController,
  getUnreadCountController,
  markReadController,
} from "../controllers/alerts-controller.js";

const router: Router = Router();

// GET /api/alerts — paginated alert feed for authenticated user
router.get("/", authMiddleware, getAlertsController);

// GET /api/alerts/unread-count — number of unread alerts
router.get("/unread-count", authMiddleware, getUnreadCountController);

// PATCH /api/alerts/read — mark all alerts as read
router.patch("/read", authMiddleware, markReadController);

export default router;
