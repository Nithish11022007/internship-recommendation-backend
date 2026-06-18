import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

const matcherSchema = z.object({
  matchScore: z.number().min(0).max(100),

  skillGaps: z.array(z.string()).default([]),

  learningPaths: z.array(z.string()).default([]),
});

export type InternshipMatcherInput = {
  resumeSkills: string[];
  projects: unknown;
  internshipTitle: string;
  internshipDescription: string;
  requiredSkills: string[];
};

export async function matchInternship(input: InternshipMatcherInput) {
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.1,
    openAIApiKey: process.env.OPENAI_API_KEY,
  });

  const structuredLlm = model.withStructuredOutput(matcherSchema);

  const response = await structuredLlm.invoke([
    {
      role: "system",
      content: `
You are an internship matching expert.

Compare a student's profile against an internship.

Return:
- matchScore (0-100)
- skillGaps
- learningPaths

Consider:
- required skills
- project relevance
- overall suitability
`,
    },
    {
      role: "user",
      content: JSON.stringify(input),
    },
  ]);

  return response;
}
