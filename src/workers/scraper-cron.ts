import { exec } from "child_process";
import path from "path";
import cron from "node-cron";

export const runScraperScript = (): Promise<string> => {
  return new Promise((resolve, reject) => {
    console.log("🕷️ [scraper-cron] Starting scraper script execution...");
    const scriptPath = path.resolve(process.cwd(), "scripts/scraper.py");

    exec(`python3 "${scriptPath}"`, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ [scraper-cron] Scraper execution failed: ${error.message}`);
        return reject(error);
      }
      if (stderr) {
        console.warn(`⚠️ [scraper-cron] Scraper stderr: ${stderr}`);
      }
      console.log(`✅ [scraper-cron] Scraper execution completed successfully.`);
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
