import { z } from "zod";

export const applySchema = z.object({
  internshipId: z.string().min(1, "internshipId is required"),
});

export const updateStatusSchema = z.object({
  status: z.enum(["APPLIED", "REVIEWING", "INTERVIEWING", "OFFERS"], {
    error: "Status must be one of: APPLIED, REVIEWING, INTERVIEWING, OFFERS",
  }),
});

export const trackerIdParamSchema = z.object({
  id: z.string().min(1, "id param is required"),
});

export type ApplyInput = z.infer<typeof applySchema>;
export type UpdateStatusInput = z.infer<typeof updateStatusSchema>;
