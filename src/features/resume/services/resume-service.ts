import fs from "node:fs/promises";
import path from "node:path";

import { PDFParse } from "pdf-parse";

import { recommendationPipeline } from "@/features/recommendations/services/recommendation-flow.js";
import { prisma } from "@/database/prisma.js";
import { recommendationEmailQueue } from "@/providers/queues.js";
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
    deadline: string | null;
    sourcePlatform: string | null;
    externalApplyLink: string | null;
  }>;
}

/**
 * Extracts raw text from a PDF buffer.
 * DOCX files are stored as-is — text extraction requires `mammoth` (not yet installed).
 */
const extractText = async (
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
    // DOCX text extraction placeholder — integrate mammoth when available
    return "[DOCX file uploaded — text extraction not yet supported]";
  }

  throw new AppError("Unsupported file type", 400);
};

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
    "typescript",
  ];

  const extracted = candidateSkills.filter((skill) =>
    normalized.includes(skill.toLowerCase()),
  );

  const unique = Array.from(new Set(extracted));

  return unique.map((skill) =>
    skill
      .split(/[^a-z0-9+.#]/i)
      .filter(Boolean)
      .join(" "),
  );
};

const buildLearningPaths = (skillGaps: string[]): string[] => {
  const paths: string[] = [];

  for (const gap of skillGaps) {
    if (gap.toLowerCase().includes("javascript") || gap.toLowerCase().includes("typescript")) {
      paths.push(`Practice ${gap} with small projects and code challenges.`);
    } else if (gap.toLowerCase().includes("react") || gap.toLowerCase().includes("next")) {
      paths.push(`Build a ${gap} portfolio project and review component patterns.`);
    } else if (gap.toLowerCase().includes("python") || gap.toLowerCase().includes("sql")) {
      paths.push(`Complete an ${gap} tutorial track and solve real datasets.`);
    } else if (gap.toLowerCase().includes("figma") || gap.toLowerCase().includes("ui") || gap.toLowerCase().includes("ux")) {
      paths.push(`Create wireframes and prototypes using ${gap}.`);
    } else {
      paths.push(`Study ${gap} through docs, exercises, and hands-on examples.`);
    }
  }

  return paths;
};

const generateRecommendationPipeline = async (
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
      company: true,
      location: true,
      requiredSkills: true,
      deadline: true,
      sourcePlatform: true,
      externalApplyLink: true,
    },
  });

  if (internships.length === 0) {
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  if (!user) {
    return;
  }

  const recommendationsToSend: RecommendationPayload["recommendations"] = [];

  for (const internship of internships) {
    const normalizedUserSkills = extractedSkills.map((skill) => skill.toLowerCase());
    const matchedSkills = internship.requiredSkills.filter((skill) =>
      normalizedUserSkills.includes(skill.toLowerCase()),
    );
    const skillGaps = internship.requiredSkills.filter(
      (skill) => !normalizedUserSkills.includes(skill.toLowerCase()),
    );

    if (matchedSkills.length === 0) {
      continue;
    }

    const matchScore = Math.min(
      99,
      Math.round(
        (matchedSkills.length /
          Math.max(internship.requiredSkills.length, 1)) *
          100,
      ),
    );

    const existing = await prisma.recommendation.findUnique({
      where: {
        resumeId_internshipId: {
          resumeId,
          internshipId: internship.id,
        },
      },
    });

    if (existing) {
      continue;
    }

    const recommendation = await prisma.recommendation.create({
      data: {
        resumeId,
        internshipId: internship.id,
        matchScore,
        matchedSkills,
        skillGaps,
        learningPaths: buildLearningPaths(skillGaps),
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
      learningPaths: buildLearningPaths(skillGaps),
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

export const uploadResume = async (
  userId: string,
  file: Express.Multer.File,
): Promise<ResumeUploadResult> => {
  const rawText = await extractText(file.path, file.mimetype);

  const relativeUrl = path
    .relative(process.cwd(), file.path)
    .replace(/\\/g, "/");

  const result = await recommendationPipeline.invoke({
    userId,
    fileName: file.originalname,
    fileUrl: relativeUrl,
    rawText,
  });

  const resume = await prisma.resume.findUniqueOrThrow({
    where: { id: result.resumeId },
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

  await generateRecommendationPipeline(
    resume.id,
    userId,
    rawText,
  );

  return resume;
};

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
