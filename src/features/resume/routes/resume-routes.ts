import { Router } from "express";
import { parseResume } from "../controllers/resume-controller.js";

const router: Router = Router();

router.post("/parse", parseResume);

export default router;