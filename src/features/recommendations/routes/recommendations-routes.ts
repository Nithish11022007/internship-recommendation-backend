import { Router } from "express";
import { authMiddleware } from "@/middleware/auth-middleware.js";
import { getRecommendations } from "../controllers/recommendations-controller.js";

const router: Router = Router();

// Retrieve recommended internships based on the user's latest resume
router.get("/", authMiddleware, getRecommendations);

export default router;
