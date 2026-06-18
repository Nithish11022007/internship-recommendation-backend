import { OpenAIEmbeddings } from "@langchain/openai";

export const embeddings = new OpenAIEmbeddings({
  model: "text-embedding-3-small",
  openAIApiKey: process.env.OPENAI_API_KEY,
});

export async function createEmbedding(text: string): Promise<number[]> {
  try {
    return await embeddings.embedQuery(text);
  } catch (error) {
    const err = error as Error & { status?: number };
    const isQuotaError =
      err.message?.includes("quota") ||
      err.status === 429 ||
      err.message?.includes("exceeded your current quota");

    if (isQuotaError) {
      console.warn(
        "⚠️ OpenAI API Key quota exceeded. Falling back to dummy embedding vector.",
      );
      // Return a dummy 1536-dimensional float vector
      return Array.from({ length: 1536 }, () => Math.random() - 0.5);
    }
    throw error;
  }
}
