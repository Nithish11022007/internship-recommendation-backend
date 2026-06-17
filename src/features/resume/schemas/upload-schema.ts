import { z } from "zod";

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadResumeSchema = z.object({
  mimetype: z.enum(ALLOWED_MIME_TYPES, {
    error: "Only PDF and DOCX files are allowed",
  }),
  size: z
    .number()
    .max(MAX_FILE_SIZE_BYTES, "File must not exceed 5 MB"),
  originalname: z.string().min(1, "File name is required"),
});

export type UploadResumeInput = z.infer<typeof uploadResumeSchema>;
