import type { Request, Response } from "express";
import { parseResumePDF } from "../services/resume-parser.js";

export const parseResume = async (req: Request, res: Response) => {
  try {
    const { text } = req.body;

    const result = await parseResumePDF(
      Buffer.from(text, "utf-8"),
    );

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
};