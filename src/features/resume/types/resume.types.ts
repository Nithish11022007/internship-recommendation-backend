import type { Resume } from "@prisma/client";

export type ResumeUploadResult = Pick<
  Resume,
  | "id"
  | "userId"
  | "fileName"
  | "fileUrl"
  | "rawText"
  | "extractedSkills"
  | "createdAt"
>;

export interface ResumeJobData {
  resumeId: string;
  userId: string;
  fileName: string;
}
