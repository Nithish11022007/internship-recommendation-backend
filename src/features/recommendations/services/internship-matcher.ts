import { ChatGroq } from "@langchain/groq";
import { z } from "zod";

import { env } from "@/config/env.js";

const matcherSchema = z.object({
  matchScore: z.number().min(0).max(100),

  matchedSkills: z.array(z.string()).default([]),

  skillGaps: z.array(z.string()).default([]),

  domainCategory: z.string(),

  learningPaths: z.array(z.string()).default([]),
});

export type InternshipMatcherInput = {
  resumeSkills: string[];
  projects: unknown;
  internshipTitle: string;
  internshipDescription: string;
  requiredSkills: string[];
};
const classifyDomain = (title: string, description: string) => {
  const text = (title + " " + description).toLowerCase();

  if (text.includes("react") || text.includes("node") || text.includes("frontend"))
    return "Web Development";

  if (text.includes("machine learning") || text.includes("artificial intelligence") || text.includes("data"))
    return "AI/ML";

  if (text.includes("figma") || text.includes("design") || text.includes("ux"))
    return "UI/UX Design";

  if (text.includes("android") || text.includes("ios") || text.includes("react native"))
    return "Mobile Development";

  if (text.includes("aws") || text.includes("docker") || text.includes("devops"))
    return "Cloud & DevOps";

  if (text.includes("security") || text.includes("cyber"))
    return "Cybersecurity";

  return "Other";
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
    (skill) => `Study ${skill} through docs and hands-on practice.`,
  );

  const domainCategory = classifyDomain(
    input.internshipTitle,
    input.internshipDescription
  );

  return {
    matchScore: score,
    matchedSkills,
    skillGaps,
    domainCategory,
    learningPaths,
  };
};
interface MatcherResponse {
  matchScore?: number;
  matchedSkills?: string[];
  skillGaps?: string[];
  domainCategory?: string;
  learningPaths?: string[];
}

const normalizeResponse = (response: MatcherResponse, input: InternshipMatcherInput) => {
  return {
    matchScore: response.matchScore ?? 0,
    matchedSkills: response.matchedSkills ?? [],
    skillGaps: response.skillGaps ?? [],
    domainCategory:
      response.domainCategory ||
      classifyDomain(input.internshipTitle, input.internshipDescription),
    learningPaths: response.learningPaths ?? [],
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

Return JSON in this format:
{
  "matchScore": number (0-100),
  "matchedSkills": string[],
  "skillGaps": string[],
  "domainCategory": string,
  "learningPaths": string[]
}

Do not return any extra keys.

Domain must be one of:
- Web Development
- AI/ML
- UI/UX Design
- Mobile Development
- Cloud & DevOps
- Cybersecurity

Be accurate and consistent.
`,
      },
      {
        role: "user",
        content: JSON.stringify(input),
      },
    ]);

    return normalizeResponse(response, input);
  } catch (error) {
    console.warn(
      "⚠️ Groq matching failed. Falling back to heuristic matching.",
      error,
    );
    return buildHeuristicMatch(input);
  }
}
// testMatcher is intentionally not called here; invoke manually for debugging only