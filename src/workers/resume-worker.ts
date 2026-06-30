import { Worker } from "bullmq";

import { getRedisClient } from "@/config/redis.js";
import { prisma } from "@/database/prisma.js";
import { recommendationPipeline } from "@/features/recommendations/services/recommendation-flow.js";
import {
  extractText,
  generateRecommendationPipeline,
} from "@/features/resume/services/resume-service.js";

const connection = getRedisClient();

export const initResumeWorker = () => {
  const worker = new Worker(
    "resumeProcessingQueue",
    async (job) => {
      console.log(`[ResumeWorker] Processing resume for job ${job.id}`);
      
      const {
        resumeId,
        userId,
        filePath,
        mimetype,
        originalname,
        relativeUrl,
      } = job.data;

      try {
        // 1. Extract Text
        const rawText = await extractText(filePath, mimetype);

        // 2. Invoke the LangGraph recommendation pipeline
        await recommendationPipeline.invoke({
          resumeId,
          userId,
          fileName: originalname,
          fileUrl: relativeUrl,
          rawText,
        });

        // 3. Generate secondary recommendations (emails, alerts)
        await generateRecommendationPipeline(resumeId, userId, rawText);

        // 4. Notify user processing is complete
        await prisma.alert.create({
          data: {
            userId,
            text: `Your resume <strong>${originalname}</strong> has been successfully parsed and your profile is updated.`,
            unread: true,
          },
        });

        console.log(`[ResumeWorker] Successfully processed resume ${resumeId}`);
      } catch (error) {
        console.error(`[ResumeWorker] Error processing resume ${resumeId}:`, error);
        
        await prisma.alert.create({
          data: {
            userId,
            text: `There was an error processing your resume <strong>${originalname}</strong>. Please try again.`,
            unread: true,
          },
        });
        
        throw error;
      }
    },
    {
      connection,
      concurrency: 5,
    },
  );

  worker.on("completed", (job) => {
    console.log(`[ResumeWorker] Job ${job.id} has completed!`);
  });

  worker.on("failed", (job, err) => {
    console.log(`[ResumeWorker] Job ${job?.id} has failed with ${err.message}`);
  });

  console.log("👷 ResumeWorker started and listening to resumeProcessingQueue");

  return worker;
};
