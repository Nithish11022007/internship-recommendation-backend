import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { authMiddleware } from "@/middleware/auth-middleware.js";
import {
  getUserResumesController,
  uploadResumeController,
} from "../controllers/resume-controller.js";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads/resumes");

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const timestamp = Date.now();
    const safeName = file.originalname.replace(/\s+/g, "_");
    cb(null, `${timestamp}-${safeName}`);
  },
});

const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const allowed = [
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];

  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF and DOCX files are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
});

const router: Router = Router();

// POST /api/resume/upload — upload and parse a resume
router.post(
  "/upload",
  authMiddleware,
  upload.single("resume"),
  uploadResumeController,
);

// GET /api/resume — list authenticated user's resumes
router.get("/", authMiddleware, getUserResumesController);

export default router;
