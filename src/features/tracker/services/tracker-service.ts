import type { ApplicationStatus } from "@prisma/client";

import { prisma } from "@/database/prisma.js";
import { emailQueue } from "@/providers/queues.js";
import { AppError } from "@/utils/app-error.js";

import type { StatusChangeJobData, TrackerEntry } from "../types/tracker.types.js";

const INTERNSHIP_SELECT = {
  id: true,
  title: true,
  company: true,
  location: true,
  deadline: true,
  logoColor: true,
  logoText: true,
} as const;

export const getUserApplications = async (
  userId: string,
): Promise<TrackerEntry[]> => {
  return prisma.applicationTracker.findMany({
    where: { userId },
    include: {
      internship: { select: INTERNSHIP_SELECT },
    },
    orderBy: { appliedTime: "desc" },
  });
};

export const applyToInternship = async (
  userId: string,
  internshipId: string,
  userEmail: string,
): Promise<TrackerEntry> => {
  // Verify internship exists
  const internship = await prisma.internship.findUnique({
    where: { id: internshipId },
    select: INTERNSHIP_SELECT,
  });

  if (!internship) {
    throw new AppError("Internship not found", 404);
  }

  // Check for duplicate application
  const existing = await prisma.applicationTracker.findUnique({
    where: { userId_internshipId: { userId, internshipId } },
  });

  if (existing) {
    throw new AppError(
      "You have already applied to this internship",
      409,
    );
  }

  const tracker = await prisma.applicationTracker.create({
    data: { userId, internshipId, status: "APPLIED" },
    include: {
      internship: { select: INTERNSHIP_SELECT },
    },
  });

  // Create an alert for the user
  await prisma.alert.create({
    data: {
      userId,
      text: `You applied to ${internship.title} at ${internship.company}`,
    },
  });

  // Queue a confirmation email
  await emailQueue.add("status-change", {
    trackerId: tracker.id,
    userId,
    internshipTitle: internship.title,
    userEmail,
    oldStatus: "APPLIED",
    newStatus: "APPLIED",
  } satisfies StatusChangeJobData);

  return tracker;
};

export const updateApplicationStatus = async (
  userId: string,
  trackerId: string,
  newStatus: ApplicationStatus,
  userEmail: string,
): Promise<TrackerEntry> => {
  const existing = await prisma.applicationTracker.findUnique({
    where: { id: trackerId },
    include: { internship: { select: INTERNSHIP_SELECT } },
  });

  if (!existing) {
    throw new AppError("Application not found", 404);
  }

  if (existing.userId !== userId) {
    throw new AppError("Forbidden", 403);
  }

  const oldStatus = existing.status;

  const updated = await prisma.applicationTracker.update({
    where: { id: trackerId },
    data: { status: newStatus },
    include: { internship: { select: INTERNSHIP_SELECT } },
  });

  // Create an alert for the status change
  await prisma.alert.create({
    data: {
      userId,
      text: `Your application for ${existing.internship.title} at ${existing.internship.company} moved to ${newStatus}`,
    },
  });

  // Queue a status-change email
  await emailQueue.add("status-change", {
    trackerId,
    userId,
    internshipTitle: existing.internship.title,
    userEmail,
    oldStatus,
    newStatus,
  } satisfies StatusChangeJobData);

  return updated;
};
