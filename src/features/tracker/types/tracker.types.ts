import type {
  ApplicationStatus,
  ApplicationTracker,
  Internship,
} from "@prisma/client";

export type { ApplicationStatus };

export type TrackerEntry = ApplicationTracker & {
  internship: Pick<
    Internship,
    | "id"
    | "title"
    | "company"
    | "location"
    | "deadline"
    | "logoColor"
    | "logoText"
  >;
};

export interface ApplyJobData {
  trackerId: string;
  userId: string;
  internshipTitle: string;
  userEmail: string;
}

export interface StatusChangeJobData {
  trackerId: string;
  userId: string;
  internshipTitle: string;
  userEmail: string;
  oldStatus: ApplicationStatus;
  newStatus: ApplicationStatus;
}
