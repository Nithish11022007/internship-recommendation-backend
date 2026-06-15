import { Router } from "express";
import { ingestJobs } from "../controllers/jobs-controller.js";

const router: Router = Router();

// Ingestion endpoint used by Python scraping service
router.post("/ingest", ingestJobs);

export default router;
