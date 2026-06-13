import type { Request, Response } from "express";
import { prisma } from "@/database/prisma.js";

export const healthCheck = async (_req: Request, res: Response) => {
  await prisma.user.findMany();

  res.json({
    success: true,
    database: "connected",
  });
};
