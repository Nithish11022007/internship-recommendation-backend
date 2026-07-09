import { exec } from "node:child_process";
import path from "node:path";
import cron from "node-cron";
import { prisma } from "@/database/prisma.js";
import { createEmbedding } from "../features/recommendations/services/embeddings.js";

/**
 * Scans the database for any internships missing vector embeddings,
 * generates them in parallel, and saves them.
 */
export const rebuildMissingEmbeddings = async (): Promise<void> => {
  console.log("🔄 [scraper-cron] Checking for internships with missing embeddings...");
  try {
    const jobs = await prisma.$queryRaw`
      SELECT id, title, company, description, "requiredSkills"
      FROM "Internship"
      WHERE embedding IS NULL;
    ` as any[];

    if (jobs.length === 0) {
      console.log("✅ [scraper-cron] All internships have embeddings. No healing needed.");
      return;
    }

    console.log(`⚠️ [scraper-cron] Found ${jobs.length} internships missing embeddings. Rebuilding...`);

    let updatedCount = 0;
    const batchSize = 10;
    
    for (let i = 0; i < jobs.length; i += batchSize) {
      const batch = jobs.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (job) => {
          try {
            const jobDescription = `${job.title} at ${job.company}. Required skills: ${(job.requiredSkills || []).join(", ")}. Description: ${job.description || ""}`;
            const jobEmbedding = await createEmbedding(jobDescription);
            const embeddingString = `[${jobEmbedding.join(",")}]`;
            
            await prisma.$executeRaw`
              UPDATE "Internship" 
              SET embedding = ${embeddingString}::vector 
              WHERE id = ${job.id};
            `;
            updatedCount++;
          } catch (e) {
            console.error(`❌ [scraper-cron] Failed to build embedding for job ${job.id}:`, e);
          }
        })
      );
    }
    console.log(`✅ [scraper-cron] Successfully self-healed and updated ${updatedCount} missing embeddings!`);
  } catch (err) {
    console.error("❌ [scraper-cron] Error during self-healing check:", err);
  }
};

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

      // Run the self-healing embedding rebuild
      await rebuildMissingEmbeddings().catch((err) => 
        console.error("❌ [scraper-cron] Self-healing step failed:", err)
      );

      resolve(stdout);
    });
  });
};

export const initScraperCron = (): void => {
  // Run an initial self-healing check on startup to clean up any past issues
  rebuildMissingEmbeddings().catch((err: Error) => {
    console.error("❌ [scraper-cron] Startup self-healing check failed:", err.message);
  });

  // Schedule scraping daily at midnight (0 0 * * *)
  cron.schedule("0 0 * * *", () => {
    runScraperScript().catch((err: Error) => {
      console.error("❌ [scraper-cron] Unhandled error in scraper-cron:", err.message);
    });
  });

  console.log("⏰ Scraper cron scheduled: daily at midnight");
};
