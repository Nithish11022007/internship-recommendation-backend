import nodemailer from "nodemailer";

import { env } from "@/config/env.js";

export const emailTransporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: {
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
  },
});

export const verifyEmailConnection = async (): Promise<void> => {
  try {
    await emailTransporter.verify();
    console.log("✅ SMTP transporter ready");
  } catch (error) {
    console.error("❌ SMTP connection failed:", error);
  }
};

export const sendEmailNotification = async (data: {
  internshipTitle: string;
  userEmail: string;
  oldStatus: string;
  newStatus: string;
}): Promise<void> => {
  const { internshipTitle, userEmail, oldStatus, newStatus } = data;
  const isNewApplication = oldStatus === newStatus && newStatus === "APPLIED";

  const subject = isNewApplication
    ? `✅ Application submitted — ${internshipTitle}`
    : `📋 Application status update — ${internshipTitle}`;

  const text = isNewApplication
    ? `You have successfully applied to ${internshipTitle}. We'll notify you when your status changes.`
    : `Your application for ${internshipTitle} has moved from ${oldStatus} → ${newStatus}.`;

  try {
    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `<p>${text}</p>`,
    });
    console.log(`📧 Email sent to ${userEmail} for job: ${internshipTitle}`);
  } catch (error) {
    console.error(`❌ Failed to send email to ${userEmail}:`, error);
  }
};

export const sendDeadlineReminderEmail = async (data: {
  userEmail: string;
  internshipTitle: string;
  company: string;
  deadline: string;
  daysLeft: number;
}): Promise<void> => {
  const { userEmail, internshipTitle, company, deadline, daysLeft } = data;
  const subject = `⏰ Deadline reminder — ${internshipTitle} (${daysLeft} day${daysLeft === 1 ? "" : "s"} left)`;

  const text = `The application deadline for ${internshipTitle} at ${company} is on ${new Date(deadline).toLocaleDateString("en-US", { dateStyle: "full" })}. That's only ${daysLeft} day${daysLeft === 1 ? "" : "s"} away!`;

  try {
    await emailTransporter.sendMail({
      from: env.SMTP_FROM,
      to: userEmail,
      subject,
      text,
      html: `<p>${text}</p><p><strong>Don't miss out — apply before the deadline.</strong></p>`,
    });
    console.log(
      `⏰ Reminder email sent to ${userEmail} for job: ${internshipTitle}`,
    );
  } catch (error) {
    console.error(`❌ Failed to send reminder email to ${userEmail}:`, error);
  }
};
