import { Router } from "express";
import { prisma } from "@/database/prisma.js";
import { runScraperScript } from "@/workers/scraper-cron.js";
import { authMiddleware } from "@/middleware/auth-middleware.js";

const router = Router();

// GET /api/scraper/logs - Fetch recent scraper logs
router.get("/logs", authMiddleware, async (req, res, next) => {
  try {
    const logs = await prisma.scraperLog.findMany({
      orderBy: { startedAt: "desc" },
      take: 50,
    });
    res.json({ success: true, logs });
  } catch (error: any) {
    next(error);
  }
});

// POST /api/scraper/trigger - Manually trigger background scraper execution
router.post("/trigger", authMiddleware, async (req, res, next) => {
  try {
    const existingPending = await prisma.scraperLog.findFirst({
      where: { status: "PENDING" },
    });

    if (existingPending) {
      res.status(409).json({
        success: false,
        message: "A scraping task is already running in the background.",
      });
      return;
    }

    // Run scraper in the background (non-blocking)
    runScraperScript().catch((err: Error) => {
      console.error("❌ Manual scraper execution failed:", err.message);
    });

    res.json({
      success: true,
      message: "Scraper triggered successfully in the background.",
    });
  } catch (error: any) {
    next(error);
  }
});

export default router;
