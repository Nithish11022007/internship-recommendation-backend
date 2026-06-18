import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

export const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001",
  apiKey: process.env.GEMINI_API_KEY,
});

export async function createEmbedding(text: string): Promise<number[]> {
  try {
    return await embeddings.embedQuery(text);
  } catch (error) {
    const err = error as Error & { status?: number };
    const isQuotaError =
      err.message?.includes("quota") ||
      err.status === 429 ||
      err.message?.includes("exceeded your current quota") ||
      err.message?.includes("API key not valid");

    if (isQuotaError) {
      console.warn(
        "⚠️ Gemini API Key quota exceeded or invalid. Falling back to dummy embedding vector.",
      );
      // Return a dummy 768-dimensional float vector
      return Array.from({ length: 768 }, () => Math.random() - 0.5);
    }
    throw error;
  }
}
