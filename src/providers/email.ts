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
