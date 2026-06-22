import { ChatGroq } from "@langchain/groq";
import { z } from "zod";

import { env } from "@/config/env.js";

const resumeParserSchema = z.object({
  extractedSkills: z.array(z.string()),

  linkedinUrl: z.string().optional(),

  githubUrl: z.string().optional(),

  portfolioUrl: z.string().optional(),

  leetcodeUrl: z.string().optional(),

  location: z.string().optional(),

  projects: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        technologies: z.array(z.string()),
      }),
    )
    .default([]),

  experience: z
    .array(
      z.object({
        role: z.string(),
        company: z.string(),
        duration: z.string(),
        description: z.string(),
      }),
    )
    .default([]),

  education: z
    .array(
      z.object({
        degree: z.string(),
        school: z.string(),
        graduationYear: z.string(),
      }),
    )
    .default([]),
});

const fallbackSkillList = [
  "javascript",
  "typescript",
  "react",
  "node.js",
  "express",
  "python",
  "sql",
  "postgres",
  "mongodb",
  "docker",
  "git",
  "aws",
  "tailwind",
  "html",
  "css",
];

const extractFallbackData = (text: string) => {
  const lowered = text.toLowerCase();

  const extractedSkills = fallbackSkillList.filter((skill) =>
    lowered.includes(skill.toLowerCase()),
  );

  const linkedinUrl =
    text.match(/https?:\/\/(www\.)?linkedin\.com\/in\/[^\s]+/i)?.[0] ?? "";

  const githubUrl =
    text.match(/https?:\/\/(www\.)?github\.com\/[^\s]+/i)?.[0] ?? "";

  const leetcodeUrl =
    text.match(/https?:\/\/(www\.)?leetcode\.com\/[^\s]+/i)?.[0] ?? "";

  const portfolioUrl =
    text.match(
      /https?:\/\/(?!.*(linkedin|github|leetcode))[^\s]+/i,
    )?.[0] ?? "";

  const projects = lowered.includes("project")
    ? [
        {
          name: "Project summary",
          description: "Resume text indicates project experience.",
          technologies: extractedSkills.slice(0, 5),
        },
      ]
    : [];

  const experience =
    lowered.includes("experience") || lowered.includes("worked")
      ? [
          {
            role: "Professional experience",
            company: "Resume-based role",
            duration: "Not specified",
            description:
              "Resume content was parsed using fallback heuristics.",
          },
        ]
      : [];

  const education =
    lowered.includes("education") || lowered.includes("degree")
      ? [
          {
            degree: "Degree information",
            school: "Resume-based education",
            graduationYear: "Not specified",
          },
        ]
      : [];

  return {
    extractedSkills,

    linkedinUrl,
    githubUrl,
    portfolioUrl,
    leetcodeUrl,

    location: "",

    projects,
    experience,
    education,
  };
};

export async function parseResumePDF(pdfBuffer: Buffer) {
  const text = pdfBuffer.toString();

  if (!env.GROQ_API_KEY) {
    console.warn(
      "⚠️ GROQ_API_KEY is not set. Using fallback resume parsing heuristics.",
    );

    return {
      rawText: text,
      ...extractFallbackData(text),
    };
  }

  const model = new ChatGroq({
    model: "llama-3.1-8b-instant",
    temperature: 0.1,
    apiKey: env.GROQ_API_KEY,
  });

  const structuredLlm = model.withStructuredOutput(resumeParserSchema, {
    method: "jsonMode",
  });

 try {
  const response = await structuredLlm.invoke([
    {
      role: "system",
      content: `
You are an expert ATS parser.

You must return a valid JSON object matching this schema:
{
  "extractedSkills": ["string"],
  "linkedinUrl": "string or empty",
  "githubUrl": "string or empty",
  "portfolioUrl": "string or empty",
  "leetcodeUrl": "string or empty",
  "location": "string or empty",
  "projects": [{ "name": "string", "description": "string", "technologies": ["string"] }],
  "experience": [{ "role": "string", "company": "string", "duration": "string", "description": "string" }],
  "education": [{ "degree": "string", "school": "string", "graduationYear": "string" }]
}
Do not return any other keys.

Extract:
- Skills
- Projects
- Experience
- Education
- LinkedIn URL
- GitHub URL
- Portfolio URL
- LeetCode URL
- Candidate location

If a value is not present return an empty string.
      `,
    },
    {
      role: "user",
      content: text,
    },
  ]);

  console.log("PARSED LINKS:", {
    linkedinUrl: response.linkedinUrl,
    githubUrl: response.githubUrl,
    portfolioUrl: response.portfolioUrl,
    leetcodeUrl: response.leetcodeUrl,
    location: response.location,
  });
console.log("RESUME TEXT SAMPLE:");
console.log(text.substring(0, 1000));
  return {
    rawText: text,
    ...response,
  };
  } catch (error) {
    console.warn(
      "⚠️ Resume parsing via Groq failed. Falling back to heuristic parsing.",
      error,
    );

    return {
      rawText: text,
      ...extractFallbackData(text),
    };
  }
}