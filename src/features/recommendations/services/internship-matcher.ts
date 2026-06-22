import { ChatGroq } from "@langchain/groq";
import { z } from "zod";

import { env } from "@/config/env.js";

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

const buildHeuristicMatch = (input: InternshipMatcherInput) => {
  const resumeSkills = input.resumeSkills.map((skill) => skill.toLowerCase());
  const requiredSkills = input.requiredSkills.map((skill) => skill.toLowerCase());
  const matchedSkills = requiredSkills.filter((skill) =>
    resumeSkills.includes(skill),
  );
  const skillGaps = requiredSkills.filter(
    (skill) => !resumeSkills.includes(skill),
  );

  const score = Math.min(
    99,
    Math.round(
      (matchedSkills.length /
        Math.max(requiredSkills.length, 1)) *
        100,
    ),
  );

  const learningPaths = skillGaps.map(
    (skill) => `Study ${skill} through docs, exercises, and hands-on examples.`,
  );

  return {
    matchScore: score,
    skillGaps,
    learningPaths,
  };
};

export async function matchInternship(input: InternshipMatcherInput) {
  if (!env.GROQ_API_KEY) {
    console.warn(
      "⚠️ GROQ_API_KEY is not set. Using heuristic internship matching.",
    );
    return buildHeuristicMatch(input);
  }

  const model = new ChatGroq({
  model: "llama-3.1-8b-instant",
    temperature: 0.1,
    apiKey: env.GROQ_API_KEY,
  });

  const structuredLlm = model.withStructuredOutput(matcherSchema, {
    method: "jsonMode",
  });

  try {
    const response = await structuredLlm.invoke([
      {
        role: "system",
        content: `
You are an internship matching expert.

Compare a student's profile against an internship.

You must return a valid JSON object matching this schema:
{
  "matchScore": number (0-100),
  "skillGaps": array of strings,
  "learningPaths": array of strings
}
Do not return any other keys.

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
  } catch (error) {
    console.warn(
      "⚠️ Groq matching failed. Falling back to heuristic matching.",
      error,
    );
    return buildHeuristicMatch(input);
  }
}
