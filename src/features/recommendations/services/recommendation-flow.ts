import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { prisma } from "@/database/prisma.js";
import { parseResumePDF } from "@/features/resume/services/resume-parser.js";
import { createEmbedding } from "./embeddings.js";
import { matchInternship } from "./internship-matcher.js";

interface MatchedInternship {
  id: string;
  title: string;
  company: string;
  description: string;
  location: string;
  requiredSkills: string[];
}

// Define the LangGraph State Annotation
export const RecommendationStateAnnotation = Annotation.Root({
  userId: Annotation<string>,
  fileName: Annotation<string>,
  fileUrl: Annotation<string | null>,
  rawText: Annotation<string>,
  resumeId: Annotation<string>,
  extractedSkills: Annotation<string[]>,
  projects: Annotation<unknown[]>,
  matchedInternships: Annotation<MatchedInternship[]>,
  recommendations: Annotation<unknown[]>,
});
const normalizeUrl = (url?: string) => {
  if (!url) return null;

  return url.startsWith("http")
    ? url
    : `https://${url}`;
};
// Node 1: Parse the resume using Groq LLM and store it in the database
async function parseResumeNode(
  state: typeof RecommendationStateAnnotation.State,
) {
  const parsedResume = await parseResumePDF(
    Buffer.from(state.rawText, "utf-8"),
  );
  console.log("PARSED RESUME DATA:", parsedResume);

  // Auto-populate profile fields from resume
 await prisma.user.update({
  where: {
    id: state.userId,
  },
  data: {
    linkedinUrl: normalizeUrl(parsedResume.linkedinUrl),
    githubUrl: normalizeUrl(parsedResume.githubUrl),
    portfolioUrl: normalizeUrl(parsedResume.portfolioUrl),
    leetcodeUrl: normalizeUrl(parsedResume.leetcodeUrl),
    location: parsedResume.location || null,
  },
});

const updatedUser = await prisma.user.findUnique({
  where: {
    id: state.userId,
  },
  select: {
    linkedinUrl: true,
    githubUrl: true,
    portfolioUrl: true,
    leetcodeUrl: true,
    location: true,
  },
});

console.log("UPDATED USER PROFILE:", updatedUser);

  let resume;
  if (state.resumeId) {
    resume = await prisma.resume.update({
      where: { id: state.resumeId },
      data: {
        rawText: state.rawText,
        extractedSkills: parsedResume.extractedSkills || [],
        projectsJson: parsedResume.projects || [],
        experienceJson: parsedResume.experience || [],
        educationJson: parsedResume.education || [],
      },
    });
  } else {
    resume = await prisma.resume.create({
      data: {
        userId: state.userId,
        fileName: state.fileName,
        fileUrl: state.fileUrl,
        rawText: state.rawText,
        extractedSkills: parsedResume.extractedSkills || [],
        projectsJson: parsedResume.projects || [],
        experienceJson: parsedResume.experience || [],
        educationJson: parsedResume.education || [],
      },
    });
  }

  return {
    resumeId: resume.id,
    extractedSkills: parsedResume.extractedSkills || [],
    projects: parsedResume.projects || [],
  };
}

// Node 2: Retrieve the top 10 relevant internships using pgvector cosine similarity search, mixing platforms
async function searchVectorMatchesNode(
  state: typeof RecommendationStateAnnotation.State,
) {
  const profileDescription = `Candidate technical skills: ${state.extractedSkills.join(", ")}`;
  const userEmbedding = await createEmbedding(profileDescription);
  const embeddingString = `[${userEmbedding.join(",")}]`;

  // Query database using cosine distance operator (<=>) on the embedding column, filtering out expired ones
  const matches = (await prisma.$queryRaw`
    SELECT 
      id, 
      title, 
      company, 
      description,
      location, 
      "requiredSkills",
      tags,
      "salaryRange",
      "logoColor",
      "logoText"
    FROM "Internship"
    WHERE embedding IS NOT NULL
      AND (deadline IS NULL OR deadline > NOW())
    ORDER BY embedding <=> ${embeddingString}::vector ASC
    LIMIT 50;
  `) as (MatchedInternship & { tags: string[] })[];

  // Group matches by source to guarantee a diverse mix of platforms
  const linkedin: typeof matches = [];
  const internshala: typeof matches = [];
  const skillIndia: typeof matches = [];
  const fallback: typeof matches = [];

  for (const match of matches) {
    const tags = (match.tags || []).map((t) => t.toLowerCase());
    if (tags.some((t) => t.includes("linkedin"))) {
      linkedin.push(match);
    } else if (tags.some((t) => t.includes("internshala"))) {
      internshala.push(match);
    } else if (tags.some((t) => t.includes("skill") || t.includes("scale") || t.includes("india"))) {
      skillIndia.push(match);
    } else {
      fallback.push(match);
    }
  }

  // Interleave different platforms to form the final balanced list (up to 15)
  const mixed: typeof matches = [];
  let i = 0;
  while (mixed.length < 15 && (linkedin[i] || internshala[i] || skillIndia[i] || fallback[i])) {
    if (linkedin[i] && mixed.length < 15) mixed.push(linkedin[i]);
    if (internshala[i] && mixed.length < 15) mixed.push(internshala[i]);
    if (skillIndia[i] && mixed.length < 15) mixed.push(skillIndia[i]);
    if (fallback[i] && mixed.length < 15) mixed.push(fallback[i]);
    i++;
  }

  return {
    matchedInternships: mixed,
  };
}

// Node 3: Match the parsed profile against the mixed internships in parallel using Groq LLM (Agent 2)
async function matchInternshipsNode(
  state: typeof RecommendationStateAnnotation.State,
) {
  const promises = state.matchedInternships.map(async (internship) => {
    try {
      const matchResult = await matchInternship({
        resumeSkills: state.extractedSkills,
        projects: state.projects,
        internshipTitle: internship.title,
        internshipDescription: internship.description,
        requiredSkills: internship.requiredSkills || [],
      });

      const rec = await prisma.recommendation.upsert({
        where: {
          resumeId_internshipId: {
            resumeId: state.resumeId,
            internshipId: internship.id,
          },
        },
        update: {
          matchScore: matchResult.matchScore,
          skillGaps: matchResult.skillGaps,
          learningPaths: matchResult.learningPaths,
        },
        create: {
          resumeId: state.resumeId,
          internshipId: internship.id,
          matchScore: matchResult.matchScore,
          skillGaps: matchResult.skillGaps,
          learningPaths: matchResult.learningPaths,
        },
      });

      return rec;
    } catch (error) {
      console.error(`Error matching internship ${internship.id}:`, error);
      return null;
    }
  });

  const results = await Promise.all(promises);
  const recommendations = results.filter((r) => r !== null);

  return {
    recommendations,
  };
}

// Build the LangGraph State Graph workflow
const workflow = new StateGraph(RecommendationStateAnnotation)
  .addNode("parseResume", parseResumeNode)
  .addNode("searchVectorMatches", searchVectorMatchesNode)
  .addNode("matchInternships", matchInternshipsNode)
  .addEdge(START, "parseResume")
  .addEdge("parseResume", "searchVectorMatches")
  .addEdge("searchVectorMatches", "matchInternships")
  .addEdge("matchInternships", END);

// Compile the workflow
export const recommendationPipeline = workflow.compile();
