import { prisma } from "@/database/prisma.js";

import type { AlertsResponse } from "../types/alerts.types.js";

const ALERT_SELECT = {
  id: true,
  userId: true,
  text: true,
  unread: true,
  createdAt: true,
} as const;

export const getUserAlerts = async (
  userId: string,
  page = 1,
  limit = 20,
): Promise<AlertsResponse> => {
  const skip = (page - 1) * limit;

  const [alerts, total] = await prisma.$transaction([
    prisma.alert.findMany({
      where: { userId },
      select: ALERT_SELECT,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.alert.count({ where: { userId } }),
  ]);

  return { alerts, total, page, limit };
};

export const markAlertsAsRead = async (
  userId: string,
): Promise<{ updatedCount: number }> => {
  const result = await prisma.alert.updateMany({
    where: { userId, unread: true },
    data: { unread: false },
  });

  return { updatedCount: result.count };
};

export const getUnreadCount = async (userId: string): Promise<number> => {
  return prisma.alert.count({ where: { userId, unread: true } });
};

/**
 * Internal — called by the cron worker to persist deadline alerts for users
 * who applied to an internship with an upcoming deadline.
 */
export const createDeadlineAlertForUsers = async (
  internshipId: string,
  internshipTitle: string,
  company: string,
  daysLeft: number,
): Promise<void> => {
  // Find all users who applied to this internship
  const applications = await prisma.applicationTracker.findMany({
    where: { internshipId },
    select: { userId: true },
  });

  if (applications.length === 0) return;

  const alertData = applications.map(({ userId }) => ({
    userId,
    text: `⏰ Deadline in ${daysLeft} day${daysLeft === 1 ? "" : "s"}: ${internshipTitle} at ${company}`,
    unread: true,
  }));

  await prisma.alert.createMany({ data: alertData });
};
