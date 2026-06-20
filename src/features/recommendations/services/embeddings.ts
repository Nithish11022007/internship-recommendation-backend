import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

import { env } from "@/config/env.js";

const hasGeminiKey = Boolean(env.GEMINI_API_KEY);

export const embeddings = hasGeminiKey
  ? new GoogleGenerativeAIEmbeddings({
      model: "gemini-embedding-001",
      apiKey: env.GEMINI_API_KEY,
    })
  : null;

const createFallbackEmbedding = (text: string): number[] => {
  const normalized = text.toLowerCase();
  const seed = normalized.split("").reduce((acc, char, index) => {
    acc += char.charCodeAt(0) * (index + 1);
    return acc;
  }, 0);

  return Array.from({ length: 768 }, (_, index) => {
    const value = Math.sin(seed * (index + 1) * 0.01) * 0.5;
    return Number((value + Math.cos(normalized.length * (index + 1) * 0.01)) / 2);
  });
};

export async function createEmbedding(text: string): Promise<number[]> {
  if (!embeddings) {
    console.warn(
      "⚠️ GEMINI_API_KEY is not set. Using deterministic fallback embedding.",
    );
    return createFallbackEmbedding(text);
  }

  try {
    return await embeddings.embedQuery(text);
  } catch (error) {
    const err = error as Error & { status?: number };
    const isQuotaError =
      err.message?.includes("quota") ||
      err.status === 429 ||
      err.message?.includes("exceeded your current quota") ||
      err.message?.includes("API key not valid");

    if (isQuotaError || err.message?.includes("API key")) {
      console.warn(
        "⚠️ Gemini API Key is invalid or quota exceeded. Falling back to deterministic embedding.",
      );
      return createFallbackEmbedding(text);
    }

    throw error;
  }
}
