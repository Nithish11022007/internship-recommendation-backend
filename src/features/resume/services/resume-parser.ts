import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";

const resumeParserSchema = z.object({
  extractedSkills: z.array(z.string()),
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
        "You are an expert ATS parser. Extract skills, education and experience.",
    },
    {
      role: "user",
      content: parsedPdf.text,
    },
  ]);

  return {
    rawText: parsedPdf.text,
    ...response,
  };
}
