import fs from "node:fs/promises";
import path from "node:path";

import { PDFParse } from "pdf-parse";
import { prisma } from "@/database/prisma.js";
import { AppError } from "@/utils/app-error.js";
import type { ResumeUploadResult } from "../types/resume.types.js";
import { parseResumePDF } from "./resume-parser.js";

const PDF_MIME = "application/pdf";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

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

export const uploadResume = async (
  userId: string,
  file: Express.Multer.File,
): Promise<ResumeUploadResult> => {
  const rawText = await extractText(file.path, file.mimetype);

  const parsedResume = await parseResumePDF(Buffer.from(rawText, "utf-8"));

  const relativeUrl = path
    .relative(process.cwd(), file.path)
    .replace(/\\/g, "/");

const resume = await prisma.resume.create({
  data: {
    userId,
    fileName: file.originalname,
    fileUrl: relativeUrl,
    rawText,

    extractedSkills: parsedResume.extractedSkills,
    projectsJson: parsedResume.projects,
    experienceJson: parsedResume.experience,
    educationJson: parsedResume.education,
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
