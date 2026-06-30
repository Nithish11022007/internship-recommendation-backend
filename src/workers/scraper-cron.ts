import { exec } from "node:child_process";
import path from "node:path";
import cron from "node-cron";
import { prisma } from "@/database/prisma.js";

export const runScraperScript = async (): Promise<string> => {
  console.log("🕷️ [scraper-cron] Starting scraper script execution...");
  
  // 1. Create a Pending Log Entry in the database
  const startedAt = new Date();
  const logEntry = await prisma.scraperLog.create({
    data: {
      status: "PENDING",
      startedAt,
    },
  });

  return new Promise((resolve, reject) => {
    const scriptPath = path.resolve(process.cwd(), "scripts/scraper.py");

    exec(`python3 "${scriptPath}"`, async (error: Error | null, stdout: string, stderr: string) => {
      const completedAt = new Date();

      if (error) {
        const errMsg = error.message || "Unknown execution error";
        console.error(`❌ [scraper-cron] Scraper execution failed: ${errMsg}`);
        
        // Update database log entry to FAILED
        await prisma.scraperLog.update({
          where: { id: logEntry.id },
          data: {
            status: "FAILED",
            errorMessage: errMsg + (stderr ? `\nStderr: ${stderr}` : ""),
            completedAt,
          },
        }).catch((dbErr) => console.error("❌ Failed to update failed ScraperLog in DB:", dbErr));

        return reject(error);
      }

      console.log(`✅ [scraper-cron] Scraper execution completed successfully.`);
      
      // Calculate how many new internships were created during the scraper execution
      let jobsIngestedCount = 0;
      try {
        jobsIngestedCount = await prisma.internship.count({
          where: {
            createdAt: {
              gte: startedAt,
            },
          },
        });
      } catch (countErr) {
        console.error("⚠️ Failed to count new internships:", countErr);
      }

      // Update database log entry to SUCCESS
      await prisma.scraperLog.update({
        where: { id: logEntry.id },
        data: {
          status: "SUCCESS",
          jobsIngestedCount,
          completedAt,
        },
      }).catch((dbErr) => console.error("❌ Failed to update successful ScraperLog in DB:", dbErr));

      resolve(stdout);
    });
  });
};

export const initScraperCron = (): void => {
  // Schedule scraping daily at midnight (0 0 * * *)
  cron.schedule("0 0 * * *", () => {
    runScraperScript().catch((err: Error) => {
      console.error("❌ [scraper-cron] Unhandled error in scraper-cron:", err.message);
    });
  });

  console.log("⏰ Scraper cron scheduled: daily at midnight");
};
