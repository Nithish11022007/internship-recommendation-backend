import { Router } from "express";
import { getCourseRecommendations, getCourseCatalog } from "../controllers/courses-controller.js";

const router: Router = Router();

// Route to get course suggestions based on skill gaps and domain
router.get("/recommend", getCourseRecommendations);

// Route to get the complete course catalog
router.get("/", getCourseCatalog);

export default router;
