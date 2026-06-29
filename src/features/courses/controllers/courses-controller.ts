import type { Request, Response, NextFunction } from "express";
import { getCoursesForSkills, getFullCourseCatalog } from "../services/courses-service.js";
import { HTTP_STATUS } from "@/constants/http-status.js";

/**
 * Endpoint handler to fetch recommended courses based on skill gaps and domain.
 * Request: GET /api/courses/recommend?skills=react,typescript&domain=Web%20Development
 */
export const getCourseRecommendations = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { skills, domain } = req.query;

    let skillsList: string[] = [];
    if (typeof skills === "string") {
      skillsList = skills.split(",").map((s) => s.trim()).filter(Boolean);
    } else if (Array.isArray(skills)) {
      skillsList = (skills as string[]).map((s) => String(s).trim()).filter(Boolean);
    }

    const domainCategory = typeof domain === "string" ? domain.trim() : undefined;

    const courses = getCoursesForSkills(skillsList, domainCategory);

    res.status(HTTP_STATUS.OK).json({
      success: true,
      skills: skillsList,
      domain: domainCategory,
      count: courses.length,
      courses,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Endpoint handler to retrieve the entire course catalog.
 * Request: GET /api/courses
 */
export const getCourseCatalog = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const courses = getFullCourseCatalog();
    res.status(HTTP_STATUS.OK).json({
      success: true,
      count: courses.length,
      courses,
    });
  } catch (error) {
    next(error);
  }
};
