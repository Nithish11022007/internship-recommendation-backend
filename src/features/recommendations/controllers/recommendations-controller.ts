import type { NextFunction, Request, Response } from "express";
import { HTTP_STATUS } from "@/constants/http-status.js";
import { prisma } from "@/database/prisma.js";
import { AppError } from "@/utils/app-error.js";

export const getRecommendations = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      throw new AppError("Unauthorized", HTTP_STATUS.UNAUTHORIZED);
    }

    // 1. Get the user's latest resume
    const latestResume = await prisma.resume.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });

    if (!latestResume) {
      return res.status(HTTP_STATUS.OK).json({
        success: true,
        data: [],
        message: "No resume found. Please upload a resume first.",
      });
    }

    // 2. Fetch recommendations for this resume, joining the Internship details
    const recommendations = await prisma.recommendation.findMany({
      where: { resumeId: latestResume.id },
      include: {
        internship: {
          select: {
            id: true,
            title: true,
            company: true,
            description: true,
            location: true,
            salaryRange: true,
            requiredSkills: true,
            tags: true,
            logoColor: true,
            logoText: true,
            deadline: true,
            applicationUrl: true,
          },
        },
      },
      orderBy: { matchScore: "desc" },
    });

    // 3. Format the response
    const formattedData = recommendations.map((rec) => ({
      id: rec.id,
      matchScore: rec.matchScore,
      skillGaps: rec.skillGaps,
      learningPaths: rec.learningPaths,
      domainCategory: rec.domainCategory,
      createdAt: rec.createdAt,
      internship: rec.internship,
    }));

    res.status(HTTP_STATUS.OK).json({
      success: true,
      data: formattedData,
    });
  } catch (error) {
    next(error);
  }
};
