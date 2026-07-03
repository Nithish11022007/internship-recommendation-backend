import fs from "node:fs/promises";
import path from "node:path";

import { PDFParse } from "pdf-parse";
import { matchInternship } from "@/features/recommendations/services/internship-matcher.js";

import { recommendationPipeline } from "@/features/recommendations/services/recommendation-flow.js";
import { prisma } from "@/database/prisma.js";
import { recommendationEmailQueue, resumeProcessingQueue } from "@/providers/queues.js";
import { AppError } from "@/utils/app-error.js";

import type { ResumeUploadResult } from "../types/resume.types.js";

const PDF_MIME = "application/pdf";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

interface RecommendationPayload {
  userId: string;
  userEmail: string;
  resumeId: string;
  resumeFileName: string;
  recommendations: Array<{
    internshipId: string;
    title: string;
    company: string;
    location: string;
    matchScore: number;
    matchedSkills: string[];
    skillGaps: string[];
    learningPaths: string[];
    domainCategory: string;
    deadline: string | null;
    sourcePlatform: string | null;
    externalApplyLink: string | null;
  }>;
}

/**
 * Extract text from resume
 */
export const extractText = async (
  filePath: string,
  mimetype: string,
): Promise<string> => {
  if (mimetype === PDF_MIME) {
    const buffer = await fs.readFile(filePath);
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return result.text.trim();
  }

  if (mimetype === DOCX_MIME) {
    return "[DOCX file uploaded — text extraction not yet supported]";
  }

  throw new AppError("Unsupported file type", 400);
};

/**
 * Extract skills from resume text
 */
const extractSkillsFromText = (rawText: string): string[] => {
  const normalized = rawText.toLowerCase();

  const candidateSkills = [
    "javascript",
    "typescript",
    "react",
    "node.js",
    "nodejs",
    "express",
    "python",
    "java",
    "sql",
    "postgres",
    "mongodb",
    "git",
    "docker",
    "aws",
    "rest api",
    "api",
    "html",
    "css",
    "tailwind",
    "next.js",
    "ui/ux",
    "figma",
    "linux",
    "testing",
    "machine learning",
    "data analysis",
  ];

  const extracted = candidateSkills.filter((skill) =>
    normalized.includes(skill.toLowerCase()),
  );

  return Array.from(new Set(extracted));
};

/**
 * MAIN PIPELINE
 */
export const generateRecommendationPipeline = async (
  resumeId: string,
  userId: string,
  rawText: string,
): Promise<void> => {
  const extractedSkills = extractSkillsFromText(rawText);

  await prisma.resume.update({
    where: { id: resumeId },
    data: { extractedSkills },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user) return;

  // Check if skills have changed to prevent spamming emails on identical re-uploads
  const previousResume = await prisma.resume.findFirst({
    where: {
      userId,
      id: { not: resumeId },
    },
    orderBy: { createdAt: "desc" },
    select: { extractedSkills: true },
  });

  if (previousResume) {
    const oldSkills = [...previousResume.extractedSkills].sort().join(",");
    const newSkills = [...extractedSkills].sort().join(",");
    if (oldSkills === newSkills) {
      console.log(`ℹ️ Resume skills have not changed for user ${user.email}. Skipping duplicate email dispatch.`);
      return;
    }
  }

  // 1. Fetch recommendations just created/upserted by the LangGraph pipeline for this resumeId
  const recommendations = await prisma.recommendation.findMany({
    where: { resumeId },
    include: {
      internship: true,
    },
  });

  const now = new Date();
  const activeRecommendations = recommendations.filter((rec) => {
    if (!rec.internship.deadline) return true;
    return new Date(rec.internship.deadline).getTime() >= now.getTime();
  });

  if (activeRecommendations.length === 0) {
    console.log(`⚠️ No active (non-expired) recommendations found in database for resume ${resumeId}. Skipping email.`);
    return;
  }

  const recommendationsToSend = activeRecommendations.map((rec) => ({
    internshipId: rec.internshipId,
    title: rec.internship.title,
    company: rec.internship.company,
    location: rec.internship.location,
    matchScore: rec.matchScore,
    matchedSkills: rec.matchedSkills,
    skillGaps: rec.skillGaps,
    learningPaths: rec.learningPaths,
    domainCategory: rec.domainCategory || "General",
    deadline: rec.internship.deadline?.toISOString() ?? null,
    sourcePlatform: rec.internship.sourcePlatform,
    externalApplyLink: rec.internship.externalApplyLink,
  }));

  // Create notifications/alerts for top 3 matching internships if not already created
  const topRecommendations = [...recommendationsToSend]
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 3);

  for (const rec of topRecommendations) {
    const existingAlert = await prisma.alert.findFirst({
      where: {
        userId,
        internshipId: rec.internshipId,
      },
    });

    if (!existingAlert) {
      const topSkills = rec.matchedSkills.slice(0, 3).join(", ");
      const missingSkills = rec.skillGaps.slice(0, 3).join(", ");
      
      const recRecord = recommendations.find(r => r.internshipId === rec.internshipId);
      
      await prisma.alert.create({
        data: {
          userId,
          recommendationId: recRecord?.id,
          internshipId: rec.internshipId,
          matchScore: rec.matchScore,
          text: `New recommendation for ${rec.title} at ${rec.company} (${rec.matchScore}% match). Top skills: ${topSkills || "n/a"}. Missing: ${missingSkills || "n/a"}`,
          unread: true,
        },
      });
    }
  }

  // 2. Queue recommendation email in BullMQ
  await recommendationEmailQueue.add(
    `recommendation-email-${resumeId}`,
    {
      userId,
      userEmail: user.email,
      resumeId,
      resumeFileName: "resume.pdf",
      recommendations: recommendationsToSend,
    } satisfies RecommendationPayload,
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 3000,
      },
    },
  );

  console.log(`🎯 Recommendation email job queued for user ${user.email} with ${recommendationsToSend.length} matches.`);
};

/**
 * Upload resume
 */
export const uploadResume = async (
  userId: string,
  file: Express.Multer.File,
): Promise<ResumeUploadResult> => {
  const relativeUrl = path
    .relative(process.cwd(), file.path)
    .replace(/\\/g, "/");

  // Create immediate placeholder resume record
  const resume = await prisma.resume.create({
    data: {
      userId,
      fileName: file.originalname,
      fileUrl: relativeUrl,
      rawText: "",
      extractedSkills: [],
    },
    select: {
      id: true,
      userId: true,
      fileName: true,
      fileUrl: true,
      rawText: true,
      extractedSkills: true,
      createdAt: true,
    },
  });

  // Dispatch background job to process the resume
  await resumeProcessingQueue.add(
    `process-resume-${resume.id}`,
    {
      resumeId: resume.id,
      userId,
      filePath: file.path,
      mimetype: file.mimetype,
      originalname: file.originalname,
      relativeUrl,
    },
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 2000 },
    },
  );

  return resume;
};

/**
 * Get resumes
 */
export const getUserResumes = async (
  userId: string,
): Promise<ResumeUploadResult[]> => {
  return prisma.resume.findMany({
    where: { userId },
    select: {
      id: true,
      userId: true,
      fileName: true,
      fileUrl: true,
      rawText: true,
      extractedSkills: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });
};