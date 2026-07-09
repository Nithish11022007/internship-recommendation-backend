import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { HTTP_STATUS } from "@/constants/http-status.js";
import { prisma } from "@/database/prisma.js";
import { createEmbedding } from "@/features/recommendations/services/embeddings.js";
import { AppError } from "@/utils/app-error.js";

// Validation schema for single job ingestion
const jobIngestSchema = z.object({
  title: z.string().min(1, "Title is required"),
  company: z.string().min(1, "Company is required"),
  description: z.string().min(1, "Description is required"),
  location: z.string().min(1, "Location is required"),
  salaryRange: z.string().optional().nullable(),
  applicationUrl: z.string().optional().nullable(),
  requiredSkills: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  logoColor: z.string().default("#B8502E"),
  logoText: z.string().min(1, "Logo text is required"),
  deadline: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val ? new Date(val) : null)),
});

// Supports single job object or array of jobs
const batchJobIngestSchema = z.union([
  jobIngestSchema,
  z.array(jobIngestSchema),
]);

export const ingestJobs = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    // 1. Authorization API Secret Key Check
    const authHeader = req.headers.authorization;
    const expectedToken = (
      process.env.API_SECRET_KEY || "your_api_ingest_secret_token"
    ).replace(/['"]/g, "");

    if (!authHeader?.startsWith("Bearer ")) {
      throw new AppError(
        "Unauthorized - Missing token",
        HTTP_STATUS.UNAUTHORIZED,
      );
    }

    const token = authHeader.split(" ")[1].replace(/['"]/g, "");
    if (token !== expectedToken) {
      throw new AppError(
        "Forbidden - Invalid API Secret Key",
        HTTP_STATUS.FORBIDDEN,
      );
    }

    // 2. Validate Payload
    const parseResult = batchJobIngestSchema.safeParse(req.body);
    if (!parseResult.success) {
      const errorDetails = parseResult.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join(", ");
      throw new AppError(
        `Validation failed: ${errorDetails}`,
        HTTP_STATUS.BAD_REQUEST,
      );
    }

    const payload = parseResult.data;
    const jobsToInsert = Array.isArray(payload) ? payload : [payload];

    // 1. Generate embeddings in parallel before writing to database
    const jobsWithEmbeddings = await Promise.all(
      jobsToInsert.map(async (job) => {
        const jobDescription = `${job.title} at ${job.company}. Required skills: ${job.requiredSkills.join(", ")}. Description: ${job.description}`;
        const jobEmbedding = await createEmbedding(jobDescription);
        return { job, jobEmbedding };
      })
    );

    // 2. Upsert/Batch Insert into Database sequentially
    let insertedCount = 0;
    for (const { job, jobEmbedding } of jobsWithEmbeddings) {
      const embeddingString = `[${jobEmbedding.join(",")}]`;

      // Find if an internship at the same company with the same title already exists
      const existingJob = await prisma.internship.findFirst({
        where: {
          title: job.title,
          company: job.company,
        },
      });

      let jobId = "";

      if (existingJob) {
        // Update existing job details
        const updatedJob = await prisma.internship.update({
          where: { id: existingJob.id },
          data: {
            description: job.description,
            location: job.location,
            salaryRange: job.salaryRange,
            applicationUrl: job.applicationUrl,
            requiredSkills: job.requiredSkills,
            tags: job.tags,
            logoColor: job.logoColor,
            logoText: job.logoText,
            deadline: job.deadline,
          },
        });
        jobId = updatedJob.id;
      } else {
        // Create new internship
        const createdJob = await prisma.internship.create({
          data: {
            title: job.title,
            company: job.company,
            description: job.description,
            location: job.location,
            salaryRange: job.salaryRange,
            applicationUrl: job.applicationUrl,
            requiredSkills: job.requiredSkills,
            tags: job.tags,
            logoColor: job.logoColor,
            logoText: job.logoText,
            deadline: job.deadline,
          },
        });
        jobId = createdJob.id;
      }

      // Update vector embedding column using raw SQL
      await prisma.$executeRaw`
        UPDATE "Internship" 
        SET embedding = ${embeddingString}::vector 
        WHERE id = ${jobId};
      `;

      insertedCount++;
    }

    res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: `Successfully ingested ${insertedCount} job(s)`,
      count: insertedCount,
    });
  } catch (error) {
    next(error);
  }
};
