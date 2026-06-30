import { Worker } from "bullmq";

import { env } from "@/config/env.js";
import { getRedisClient } from "@/config/redis.js";
import type { StatusChangeJobData } from "@/features/tracker/types/tracker.types.js";
import { emailTransporter } from "@/providers/email.js";

interface DeadlineReminderJobData {
  userId: string;
  userEmail: string;
  internshipTitle: string;
  company: string;
  deadline: string;
  daysLeft: number;
}

interface RecommendationEmailJobData {
  userId: string;
  userName?: string;
  userEmail: string;
  email?: string;
  resumeId: string;
  resumeFileName: string;
  recommendations: RecommendationEmailItem[];
}

interface RecommendationEmailItem {
  internshipId: string;
  title: string;
  company: string;
  domain?: string | null;
  domainCategory?: string | null;
  location?: string | null;
  matchScore: number;
  matchedSkills: string[];
  skillGaps?: string[];
  missingSkills?: string[];
  learningPaths: string[];
  deadline: string | null;
  sourcePlatform: string | null;
  externalApplyLink?: string | null;
  applicationLink?: string | null;
  internship?: {
    url?: string | null;
  };
}

const connection = getRedisClient();

const supportEmail = env.SMTP_FROM;

const domainTitles: Record<string, string> = {
  "ai / machine learning": "AI / Machine Learning Opportunities",
  ai: "AI / Machine Learning Opportunities",
  "artificial intelligence": "AI / Machine Learning Opportunities",
  "cloud computing": "Cloud Computing Opportunities",
  cloud: "Cloud Computing Opportunities",
  "cyber security": "Cyber Security Opportunities",
  cybersecurity: "Cyber Security Opportunities",
  "data science": "Data Science Opportunities",
  data: "Data Science Opportunities",
  "machine learning": "AI / Machine Learning Opportunities",
  mobile: "Mobile Development Opportunities",
  "mobile development": "Mobile Development Opportunities",
  other: "Other Opportunities",
  web: "Web Development Opportunities",
  "web development": "Web Development Opportunities",
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const normalizeDomain = (domain: string | null | undefined): string => {
  if (!domain?.trim()) return "other";
  return domain.trim().toLowerCase();
};

const getDomainTitle = (domain: string): string => {
  const normalized = normalizeDomain(domain);
  return (
    domainTitles[normalized] ?? `${escapeHtml(domain.trim())} Opportunities`
  );
};

const groupRecommendationsByDomain = (
  recommendations: RecommendationEmailItem[],
): Map<string, RecommendationEmailItem[]> => {
  const grouped = new Map<string, RecommendationEmailItem[]>();

  for (const recommendation of recommendations) {
    const domain = normalizeDomain(
      recommendation.domain ?? recommendation.domainCategory,
    );
    const existing = grouped.get(domain) ?? [];
    existing.push(recommendation);
    grouped.set(domain, existing);
  }

  return grouped;
};

const getMatchBadgeColor = (score: number): string => {
  if (score >= 90) return "#166534";
  if (score >= 80) return "#15803d";
  if (score >= 70) return "#c2410c";
  return "#b91c1c";
};

const formatDeadline = (deadline: string | null): string | null => {
  if (!deadline) return null;

  const parsedDeadline = new Date(deadline);
  if (Number.isNaN(parsedDeadline.getTime())) return null;

  return parsedDeadline.toLocaleDateString("en-US", {
    dateStyle: "medium",
  });
};

const getApplyLink = (recommendation: RecommendationEmailItem): string | null =>
  recommendation.applicationLink ??
  recommendation.externalApplyLink ??
  recommendation.internship?.url ??
  null;

const renderSkillBadges = (
  skills: string[],
  variant: "matched" | "missing",
): string => {
  if (skills.length === 0) {
    return `<span style="color:#64748b;font-size:13px;line-height:20px;">None listed</span>`;
  }

  const backgroundColor = variant === "matched" ? "#dcfce7" : "#fef3c7";
  const textColor = variant === "matched" ? "#166534" : "#92400e";
  const borderColor = variant === "matched" ? "#bbf7d0" : "#fde68a";

  return skills
    .map(
      (skill) => `
        <span style="display:inline-block;margin:0 6px 6px 0;padding:5px 10px;border-radius:999px;background:${backgroundColor};border:1px solid ${borderColor};color:${textColor};font-size:12px;line-height:16px;font-weight:600;">
          ${escapeHtml(skill)}
        </span>
      `,
    )
    .join("");
};

const renderInternshipCard = (
  recommendation: RecommendationEmailItem,
): string => {
  const deadline = formatDeadline(recommendation.deadline);
  const applyLink = getApplyLink(recommendation);
  const missingSkills =
    recommendation.missingSkills ?? recommendation.skillGaps ?? [];

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 16px 0;border-collapse:separate;border-spacing:0;">
      <tr>
        <td style="padding:22px;border:1px solid #e2e8f0;border-radius:14px;background:#ffffff;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            <tr>
              <td style="vertical-align:top;padding:0 12px 12px 0;">
                <h3 style="margin:0 0 6px 0;color:#0f172a;font-family:Arial,Helvetica,sans-serif;font-size:19px;line-height:26px;font-weight:700;">
                  ${escapeHtml(recommendation.title)}
                </h3>
                <p style="margin:0;color:#334155;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:22px;font-weight:600;">
                  ${escapeHtml(recommendation.company)}
                </p>
                ${
                  recommendation.location
                    ? `<p style="margin:4px 0 0 0;color:#64748b;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;">${escapeHtml(recommendation.location)}</p>`
                    : ""
                }
              </td>
              <td align="right" style="vertical-align:top;padding:0 0 12px 0;width:110px;">
                <span style="display:inline-block;padding:7px 10px;border-radius:999px;background:${getMatchBadgeColor(recommendation.matchScore)};color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:16px;font-weight:700;white-space:nowrap;">
                  ${recommendation.matchScore}% Match
                </span>
              </td>
            </tr>
          </table>

          <p style="margin:8px 0 8px 0;color:#0f172a;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:700;">Matched Skills</p>
          <div style="margin:0 0 12px 0;">${renderSkillBadges(recommendation.matchedSkills, "matched")}</div>

          <p style="margin:8px 0 8px 0;color:#0f172a;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:20px;font-weight:700;">Missing Skills</p>
          <div style="margin:0 0 16px 0;">${renderSkillBadges(missingSkills, "missing")}</div>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
            <tr>
              <td style="vertical-align:middle;color:#64748b;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:20px;">
                ${deadline ? `Deadline: <strong style="color:#334155;">${deadline}</strong>` : ""}
              </td>
              <td align="right" style="vertical-align:middle;">
                ${
                  applyLink
                    ? `<a href="${escapeHtml(applyLink)}" style="display:inline-block;padding:10px 16px;border-radius:8px;background:#0f172a;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:18px;font-weight:700;text-decoration:none;">Apply Now</a>`
                    : ""
                }
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
};

const renderDomainSection = (
  domain: string,
  recommendations: RecommendationEmailItem[],
): string => `
  <tr>
    <td style="padding:8px 28px 0 28px;">
      <h2 style="margin:18px 0 14px 0;color:#0f172a;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:30px;font-weight:800;">
        ${getDomainTitle(domain)}
      </h2>
      ${recommendations.map(renderInternshipCard).join("")}
    </td>
  </tr>
`;

const generateRecommendationEmailText = (
  recommendations: RecommendationEmailItem[],
): string => {
  const groupedRecommendations = groupRecommendationsByDomain(recommendations);
  const sections = Array.from(groupedRecommendations.entries())
    .map(([domain, items]) => {
      const lines = items.map(
        (recommendation) =>
          `- ${recommendation.title} at ${recommendation.company} (${recommendation.matchScore}% match)`,
      );

      return `${getDomainTitle(domain)}\n${lines.join("\n")}`;
    })
    .join("\n\n");

  return `You have ${recommendations.length} new recommendation(s) based on your latest resume.\n\n${sections}`;
};

const generateRecommendationEmail = (
  data: RecommendationEmailJobData,
): string => {
  const groupedRecommendations = groupRecommendationsByDomain(
    data.recommendations,
  );
  const greetingName = data.userName?.trim()
    ? escapeHtml(data.userName.trim())
    : "there";

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0;padding:0;background:#f8fafc;border-collapse:collapse;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;border-collapse:collapse;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;">
            <tr>
              <td style="padding:34px 28px 22px 28px;background:#0f172a;">
                <h1 style="margin:0 0 12px 0;color:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:28px;line-height:36px;font-weight:800;">
                  Hello ${greetingName}
                </h1>
                <p style="margin:0;color:#e2e8f0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:24px;">
                  Here are your latest personalized internship recommendations generated based on your uploaded resume.
                </p>
                <p style="margin:12px 0 0 0;color:#cbd5e1;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:23px;">
                  We grouped your opportunities by career domain for easier browsing.
                </p>
              </td>
            </tr>
            ${Array.from(groupedRecommendations.entries())
              .map(([domain, recommendations]) =>
                renderDomainSection(domain, recommendations),
              )
              .join("")}
            <tr>
              <td style="padding:10px 28px 32px 28px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;background:#f8fafc;border-radius:12px;">
                  <tr>
                    <td style="padding:20px;color:#475569;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;">
                      <p style="margin:0 0 10px 0;">Thank you for using ConnectIntern to discover opportunities that fit your profile.</p>
                      <p style="margin:0 0 10px 0;">These recommendations are personalized based on your uploaded resume.</p>
                      <p style="margin:0;">For support, contact <a href="mailto:${escapeHtml(supportEmail)}" style="color:#0f172a;font-weight:700;text-decoration:underline;">${escapeHtml(supportEmail)}</a>.</p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  `;
};

const emailWorker = new Worker<StatusChangeJobData>(
  "emailQueue",
  async (job) => {
    const { internshipTitle, userEmail, oldStatus, newStatus } = job.data;

    const isNewApplication = oldStatus === newStatus && newStatus === "APPLIED";

    const subject = isNewApplication
      ? `✅ Application submitted — ${internshipTitle}`
      : `📋 Application status update — ${internshipTitle}`;

    const text = isNewApplication
      ? `You have successfully applied to ${internshipTitle}. We'll notify you when your status changes.`
      : `Your application for ${internshipTitle} has moved from ${oldStatus} → ${newStatus}.`;

    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `<p>${text}</p>`,
    });

    console.log(`📧 Email sent to ${userEmail} for job: ${job.name}`);
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

const deadlineReminderWorker = new Worker<DeadlineReminderJobData>(
  "deadlineReminderQueue",
  async (job) => {
    const { userEmail, internshipTitle, company, deadline, daysLeft } =
      job.data;

    const subject = `⏰ Deadline reminder — ${internshipTitle} (${daysLeft} day${daysLeft === 1 ? "" : "s"} left)`;

    const text = `The application deadline for ${internshipTitle} at ${company} is on ${new Date(deadline).toLocaleDateString("en-US", { dateStyle: "full" })}. That's only ${daysLeft} day${daysLeft === 1 ? "" : "s"} away!`;

    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `<p>${text}</p><p><strong>Don't miss out — apply before the deadline.</strong></p>`,
    });

    console.log(`⏰ Reminder email sent to ${userEmail} for job: ${job.name}`);
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

const recommendationEmailWorker = new Worker<RecommendationEmailJobData>(
  "recommendationEmailQueue",
  async (job) => {
    const { userEmail, recommendations } = job.data;

    const subject = "🎯 New internship recommendations are ready";
    const text = generateRecommendationEmailText(recommendations);

    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: generateRecommendationEmail(job.data),
    });

    console.log(
      `🎯 Recommendation email sent to ${userEmail} for job: ${job.name}`,
    );
  },
  {
    connection,
    concurrency: 5,
    limiter: { max: 10, duration: 1000 },
  },
);

for (const worker of [
  emailWorker,
  deadlineReminderWorker,
  recommendationEmailWorker,
]) {
  worker.on("completed", (job) => {
    console.log(`✅ Worker job completed: [${worker.name}] ${job.id}`);
  });

  worker.on("failed", (job, err) => {
    console.error(
      `❌ Worker job failed: [${worker.name}] ${job?.id} — ${err.message}`,
    );
  });
}

export const initWorkers = (): void => {
  console.log(
    "🔧 BullMQ workers initialized: emailWorker, deadlineReminderWorker, recommendationEmailWorker",
  );
};

export { deadlineReminderWorker, emailWorker, recommendationEmailWorker };
