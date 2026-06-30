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

  const internships = await prisma.internship.findMany({
    select: {
      id: true,
      title: true,
      description: true, // ✅ important
      company: true,
      location: true,
      requiredSkills: true,
      deadline: true,
      sourcePlatform: true,
      externalApplyLink: true,
    },
  });

  if (internships.length === 0) return;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user) return;

  const recommendationsToSend: RecommendationPayload["recommendations"] = [];

  for (const internship of internships) {
    // ✅ CALL MATCHER (MAIN LOGIC)
    const result = await matchInternship({
      resumeSkills: extractedSkills,
      projects: [],
      internshipTitle: internship.title,
      internshipDescription: internship.description || "",
      requiredSkills: internship.requiredSkills || [],
    });

    if (result.matchedSkills.length === 0) continue;

    const {
      matchScore,
      matchedSkills,
      skillGaps,
      domainCategory,
      learningPaths,
    } = result;

    const existing = await prisma.recommendation.findUnique({
      where: {
        resumeId_internshipId: {
          resumeId,
          internshipId: internship.id,
        },
      },
    });

    if (existing) continue;

    const recommendation = await prisma.recommendation.create({
      data: {
        resumeId,
        internshipId: internship.id,
        matchScore,
        matchedSkills,
        skillGaps,
        learningPaths,
        domainCategory,
      },
      select: {
        id: true,
        internshipId: true,
        matchScore: true,
      },
    });

    const topSkills = matchedSkills.slice(0, 3).join(", ");
    const missingSkills = skillGaps.slice(0, 3).join(", ");

    await prisma.alert.create({
      data: {
        userId,
        recommendationId: recommendation.id,
        internshipId: internship.id,
        matchScore,
        text: `New recommendation for ${internship.title} at ${internship.company} (${matchScore}% match). Top skills: ${topSkills || "n/a"}. Missing: ${missingSkills || "n/a"}`,
        unread: true,
      },
    });

    recommendationsToSend.push({
      internshipId: internship.id,
      title: internship.title,
      company: internship.company,
      location: internship.location,
      matchScore,
      matchedSkills,
      skillGaps,
      learningPaths,
      domainCategory,
      deadline: internship.deadline?.toISOString() ?? null,
      sourcePlatform: internship.sourcePlatform,
      externalApplyLink: internship.externalApplyLink,
    });
  }

  if (recommendationsToSend.length > 0) {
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
  }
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