import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

const resumeParserSchema = z.object({
  extractedSkills: z.array(z.string()),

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
export async function parseResumePDF(pdfBuffer: Buffer) {
  const parsedPdf = {
    text: pdfBuffer.toString(),
  };
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.1,
    openAIApiKey: process.env.OPENAI_API_KEY,
  });
  const structuredLlm = model.withStructuredOutput(resumeParserSchema);

  const response = await structuredLlm.invoke([
    {
      role: "system",
      content:
        "You are an expert ATS parser. Extract skills, projects, education and experience from the resume. Return project names, descriptions and technologies used.",
    },
    {
      role: "user",
      content: parsedPdf.text,
    },
  ]);
  console.log("GROQ RESPONSE:");
  console.dir(response, { depth: null });

  return {
    rawText: parsedPdf.text,
    ...response,
  };
}
