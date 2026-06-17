import type { Alert } from "@prisma/client";

export type AlertEntry = Pick<
  Alert,
  "id" | "userId" | "text" | "unread" | "createdAt"
>;

export interface AlertsResponse {
  alerts: AlertEntry[];
  total: number;
  page: number;
  limit: number;
}
