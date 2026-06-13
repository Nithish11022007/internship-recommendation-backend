 # 🎯 Internship Recommendation - Backend

A scalable, secure, and type-safe backend powering the **Internship Recommendation** platform.

The backend handles authentication, user management, resume uploads, AI-powered portfolio generation, resume analysis, intelligent chat assistance, portfolio analytics, PDF export, and content generation while following modern backend engineering practices and production-grade backend architecture.

The platform uses **OpenAI + LangChain Chains** to analyze resumes, user profiles, skills, experience, and projects to intelligently generate professional portfolios for developers and job seekers.

---

# 🚀 Tech Stack

## Core

* **Node.js** — JavaScript runtime

* **Express.js** — Backend web framework

* **TypeScript** — Type-safe backend development

---

## Database

* **PostgreSQL** — Relational database for structured application data

* **Prisma ORM** — Type-safe database access and migrations

---

## Authentication

* **Better Auth** — Authentication and session management

---

## AI Layer

* **OpenAI API** — Powers all AI capabilities (`gpt-4o-mini`)

* **LangChain** — Predictable AI workflows, prompt orchestration, chains, and structured outputs

---

## File Management

* **Multer** — File upload handling for resume PDFs and media files

* **pdf-parse** — Extracts text from uploaded resume PDFs

---

## PDF Generation

* **PDFKit** — Dynamic PDF generation

* **Puppeteer** — HTML → PDF rendering for professional portfolio exports  

---

## Validation & Security

* **Zod** — Runtime request validation

* **Helmet** — Security headers

* **express-rate-limit** — API abuse prevention

* **CORS** — Cross-origin request handling

* **xss-clean** — Input sanitization

---

## Code Quality

* **Biome** — Formatting, linting, and code quality enforcement

---

# 🎯 About the Project

The **Internship Recommendation** platform helps users automatically create professional portfolios using AI.

The system analyzes:

* Resume content
* Skills
* Experience
* Projects
* Career goals
* Portfolio data

Then intelligently generates:

* Portfolio content
* About Me section
* Project descriptions
* Skill suggestions
* Resume feedback
* Portfolio improvements

The backend is responsible for:

* Authentication & Authorization

* User Profile Management

* Resume Upload & Parsing

* AI Portfolio Generation

* AI Resume Analysis

* Portfolio CRUD Operations

* Portfolio Template Management

* AI Content Generation

* AI Chat Assistant

* Portfolio Analytics

* PDF Portfolio Export

* File Upload Management

* Database Management

* API Delivery

---

# 🚀 Installation

## Prerequisites

Make sure the following tools are installed:

* **Node.js v20+**

* **PostgreSQL**

* **pnpm**

* **OpenAI API Key**

---

## Setup

Clone the repository:

```bash
git clone <repository-url>
```

Navigate into project:

```bash
cd internship-recommendation-backend
```

Install dependencies:

```bash
pnpm install
```

Create environment variables:

```bash
cp .env.example .env
```

Generate Prisma Client:

```bash
pnpm prisma generate
```

Run database migrations:

```bash
pnpm prisma migrate dev
```

Start development server:

```bash
pnpm dev
```

Backend will run at:

```txt
http://localhost:3000
```

---

# 🔐 Environment Variables

Example configuration:

```env
NODE_ENV=development

PORT=3000

DATABASE_URL="postgresql://username:password@localhost:5432/internship-recommendation-db"

BETTER_AUTH_SECRET="your-secret"

BETTER_AUTH_URL="http://localhost:3000"

OPENAI_API_KEY="your-openai-api-key"

OPENAI_MODEL="gpt-4o-mini"

MAX_FILE_SIZE=5242880

UPLOAD_PATH="./uploads"

CLIENT_URL="http://localhost:5173"
```

---

# 📜 Available Scripts

```bash
pnpm dev                 # Start development server

pnpm build               # Build application

pnpm start               # Run production build

pnpm prisma generate     # Generate Prisma Client

pnpm prisma migrate dev  # Run migrations

pnpm prisma studio       # Open Prisma Studio

pnpm lint                # Run lint checks

pnpm format              # Format code

pnpm check               # Run Biome checks

pnpm check:fix           # Automatically fix issues
```

---

# 🏗️ Architecture

The backend follows a **Feature-Based Architecture**.

Each feature owns its:

* Routes

* Controllers

* Services

* Schemas

* Types

* Utilities

* Constants

* Database Queries

This keeps business logic isolated and makes the project easier to maintain and scale.

---

## Rule of Thumb

Before creating a file in a root-level directory, ask:

> Will this be reused across multiple features?

If yes → place it in shared folders.

If no → keep it inside the feature.

---

# 📂 Project Structure

```txt
internship-recommendation-backend/
src/
│
├── config/
│   ├── env.ts
│   ├── openai.ts
│   └── auth.ts
│
├── constants/
│
├── middleware/
│
├── providers/
│   └── langchain.ts
│
├── database/
│
├── types/
│
├── utils/
│
├── features/
│
│   ├── authentication/
│   │
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── users/
│   │
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── resume/
│   │
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── prompts/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── portfolio/
│   │
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── schemas/
│   │   ├── prompts/
│   │   ├── templates/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── ai-content/
│   │
│   ├── ai-chat/
│   │
│   ├── analytics/
│   │
│   └── pdf-export/
│
├── app.ts
└── server.ts
```

---

# 📁 Folder Responsibilities

| Folder       | Responsibility                            |
| ------------ | ----------------------------------------- |
| `features`   | Feature-specific business logic           |
| `middleware` | Global middleware                         |
| `providers`  | Shared providers                          |
| `schemas`    | Shared Zod validation schemas             |
| `services`   | Shared reusable services                  |
| `types`      | Shared TypeScript types                   |
| `utils`      | Shared utility functions                  |
| `config`     | Environment and application configuration |
| `database`   | Prisma database utilities                 |
| `uploads`    | Local uploaded file storage               |

---

# 🔄 Request Flow

```txt
Request
   ↓
Route
   ↓
Middleware
   ↓
Controller
   ↓
Service
   ↓
LangChain Workflow
   ↓
OpenAI API
   ↓
Prisma ORM
   ↓
PostgreSQL
   ↓
Response
```

---

# 🤖 AI Strategy

AI features are powered by:

> **OpenAI API + LangChain Chains**

The **Internship Recommendation** backend intentionally uses **deterministic AI chains instead of agents**.

This ensures:

* Predictable behavior

* Easier debugging

* Better production stability

* Lower cost

* Easier maintenance

* Less hallucination risk

---

## AI Responsibilities

The AI layer handles:

* Resume Analysis

* Portfolio Generation

* About Me Generation

* Project Description Optimization

* Skill Suggestions

* Portfolio Improvement Suggestions

* AI Chat Assistance

---

## AI Workflow

```txt
User Input
      ↓
Prompt Template
      ↓
LangChain Chain
      ↓
OpenAI API
      ↓
Structured Output
      ↓
Database
      ↓
Frontend Rendering
```

---

## Why Chains Instead of Agents?

Agents are powerful but introduce:

* Complexity
* Tool-calling issues
* Unpredictable execution
* Higher costs
* More debugging difficulty

For this platform, most workflows are predictable.

Example:

```txt
Resume Upload
      ↓
Resume Parsing
      ↓
Portfolio Generation Prompt
      ↓
OpenAI Response
      ↓
Structured Portfolio JSON
      ↓
Save to Database
```

A deterministic chain is simpler and more production-safe.

---

# 🗄️ Database Strategy

All database operations must happen through **Prisma ORM**.

---

## Database Flow

```txt
Schema
   ↓
Migration
   ↓
Database
   ↓
Prisma Client
   ↓
Service Layer
```

---

## Rules

✅ Use Prisma Client

✅ Keep DB queries inside services

✅ Use migrations

❌ Avoid raw SQL unless absolutely necessary

❌ Never query DB inside controllers

---

# 📝 Validation Rules

Every incoming request must be validated.

Validation is handled through **Zod Schemas**.

Used for:

* Request Body
* Query Params
* Route Params
* Environment Variables

Example:

```ts
const generatePortfolioSchema = z.object({
  resumeId: z.string(),
});
```

Controllers should never trust incoming request data.

---

# 🛡️ Security Strategy

Security is treated as a first-class concern.

Implemented protections:

* Environment variable validation

* Secure authentication

* Protected routes

* Input validation

* File upload validation

* File size restrictions

* Rate limiting

* XSS sanitization

* Helmet security headers

* Secure session handling

* CORS configuration

---

## Rate Limiting

AI routes are protected using:

```txt
20 requests/minute per IP
```

Applied on:

```txt
/ai/*
```

to prevent abuse of OpenAI resources.

---
# 📐 Development Guidelines

## File Naming Convention

Use **kebab-case** for all files and folders.

✅ Good

```txt
portfolio-generation-service.ts

resume-analysis-schema.ts

auth-controller.ts
```

❌ Bad

```txt
PortfolioGenerationService.ts

ResumeAnalysisSchema.ts

AuthController.ts
```

---

## Controller Naming

```txt
auth-controller.ts

user-controller.ts

resume-controller.ts

portfolio-controller.ts

ai-chat-controller.ts
```

---

## Service Naming

```txt
auth-service.ts

user-service.ts

resume-upload-service.ts

resume-parse-service.ts

portfolio-service.ts

portfolio-generation-service.ts

ai-chat-service.ts
```

---

## Schema Naming

```txt
auth-schemas.ts

upload-resume-schema.ts

generate-portfolio-schema.ts

update-portfolio-schema.ts
```

---

## Route Naming

```txt
auth-routes.ts

user-routes.ts

resume-routes.ts

portfolio-routes.ts

analytics-routes.ts
```

---

## Type Naming

```txt
user.types.ts

resume.types.ts

portfolio.types.ts

analytics.types.ts
```

---

## Import Order

Always follow consistent import order.

```ts
// Node modules
import fs from "node:fs";

// Third-party packages
import express from "express";
import { z } from "zod";

// Internal modules
import { prisma } from "@/database/prisma";
import { portfolioService } from "@/features/portfolio/services/portfolio-service";

// Relative imports
import "./some-file";
```

---

# 🧩 Shared Utilities

## AppError

Use centralized error handling.

Example:

```ts
throw new AppError("Portfolio not found", 404);
```

Avoid:

```ts
res.status(500).json({
  message: "Something went wrong",
});
```

inside services.

---

## asyncHandler

All async controllers must be wrapped.

Example:

```ts
router.get(
  "/profile",
  asyncHandler(userController.getProfile)
);
```

This prevents repetitive:

```ts
try {
} catch (error) {}
```

blocks in every controller.

---

# 🔐 Authentication Strategy

Authentication is powered by **Better Auth**.

Features include:

* Sign Up

* Sign In

* Sign Out

* Session Management

* Protected Routes

* Secure Cookies

* Session Validation

Authentication-related logic stays inside:

```txt
features/authentication/
```

---

## Authentication Flow

```txt
User Login
      ↓
Better Auth
      ↓
Session Created
      ↓
Cookie Returned
      ↓
Protected Routes Access
```

---

# 📄 Resume Upload Flow

Resume upload is handled using:

* **Multer**
* **pdf-parse**

Only:

```txt
PDF files
```

are allowed.

Maximum upload size:

```txt
5 MB
```

---

## Upload Flow

```txt
Upload Resume
      ↓
Multer Middleware
      ↓
Validate File Type
      ↓
Store File in uploads/
      ↓
Save Metadata to Database
      ↓
pdf-parse Extracts Text
      ↓
Save rawText to Resume Table
```

Uploaded resumes are stored locally in:

```txt
/uploads
```

This folder should always be:

```txt
.gitignored
```

---

# 🤖 Portfolio Generation Flow

Portfolio generation is powered by:

> **OpenAI + LangChain Chains**

---

## Generation Flow

```txt
Resume Upload
      ↓
Resume Parsing
      ↓
Extract rawText
      ↓
Prompt Template
      ↓
LangChain Chain
      ↓
ChatOpenAI
      ↓
Structured JSON Output
      ↓
Save Portfolio
      ↓
Return Response
```

The chain uses:

```txt
PromptTemplate
        ↓
ChatOpenAI
        ↓
StructuredOutputParser
```

to ensure predictable and valid portfolio generation.

---

# 💬 AI Chat Strategy

The platform includes an intelligent AI assistant.

Features:

* Portfolio-aware conversations

* Resume-aware context

* Career guidance

* Portfolio improvement suggestions

* Context memory

---

## Chat Flow

```txt
User Message
      ↓
Conversation Memory
      ↓
Inject User Portfolio Context
      ↓
LangChain Conversation Chain
      ↓
OpenAI API
      ↓
AI Response
      ↓
Save Chat History
```

Chat history is stored in:

```txt
ChatMessage
```

table in PostgreSQL.

Conversation memory:

```txt
Last 10 messages
```

are maintained for contextual conversations.

---

# 📊 Analytics Strategy

Analytics are used to track:

* Portfolio views

* Visitor counts

* Daily engagement

---

## Analytics Flow

```txt
Portfolio Viewed
      ↓
Track Endpoint Hit
      ↓
Save Analytics Record
      ↓
Aggregate Metrics
      ↓
Return Dashboard Stats
```

Tracked metrics include:

* Total views

* Views per day

* Portfolio performance

---

# 📄 PDF Export Strategy

Portfolio export supports:

* **PDFKit**
* **Puppeteer**

---

## PDF Export Flow

```txt
Portfolio JSON
      ↓
Generate HTML Template
      ↓
Puppeteer Render
      ↓
PDF Generated
      ↓
Stream Response
```

Alternative programmatic PDF generation:

```txt
Portfolio JSON
      ↓
PDFKit
      ↓
Custom PDF Layout
      ↓
Download
```

Export endpoint:

```txt
GET /portfolio/:id/export
```

Returns:

```txt
application/pdf
```

response.

---

# ⚡ Middleware Responsibilities

## auth-middleware.ts

Responsible for:

* Session validation

* Protecting private routes

* Attaching `req.user`

---

## error-middleware.ts

Responsible for:

* Centralized error handling

* Consistent API errors

* Handling AppError

---

## rate-limit.ts

Responsible for:

* Preventing abuse

* Limiting AI API usage

* OpenAI cost protection

---

# 🧪 API Validation Rules

Every endpoint must follow:

```txt
Request
      ↓
Zod Validation
      ↓
Controller
      ↓
Service
      ↓
Database / OpenAI
      ↓
Response
```

Controllers should:

✅ Validate input

✅ Call service

✅ Return response

Controllers should NOT:

❌ Contain business logic

❌ Access Prisma directly

❌ Call OpenAI directly

---

# 📦 Environment Config Rules

Environment variables are validated at startup using **Zod**.

If a required variable is missing:

```txt
Application crashes immediately
```

This avoids runtime surprises.

Example:

```ts
OPENAI_API_KEY
DATABASE_URL
BETTER_AUTH_SECRET
```

must exist before app starts.

---

# 🧹 TypeScript Rules

* Avoid `any`

* Prefer `unknown`

* Use strict mode

* Reuse shared types

* Keep feature-specific types local

* Use path aliases:

```txt
@/*
```

instead of deep relative imports.

Example:

✅ Good

```ts
import { prisma } from "@/database/prisma";
```

❌ Bad

```ts
import { prisma } from "../../../../database/prisma";
```

---

# 🛡️ Security Guidelines

Follow secure-by-default principles.

### Never:

❌ Commit `.env`

❌ Expose secrets

❌ Trust user input

❌ Skip validation

❌ Allow unrestricted uploads

---

### Always:

✅ Validate requests

✅ Sanitize inputs

✅ Protect private routes

✅ Use secure sessions

✅ Rate-limit AI routes

✅ Validate uploaded files

✅ Restrict upload size

---

# 🎯 Development Principles

This project follows:

* Type Safety First

* Feature-Based Architecture

* Service-Oriented Design

* Separation of Concerns

* Secure by Default

* Predictable AI Workflows

* Clean Code Practices

* Maintainability Over Cleverness

* Scalability Over Short-Term Convenience

* Simplicity Over Premature Complexity

---

# ✅ Pull Request Checklist

Before creating a PR run:

```bash
pnpm check

pnpm build
```

Ensure:

* No TypeScript errors

* No linting issues

* Build succeeds

* Database migrations are included

* New code follows conventions

* Feature-specific code stays inside features

* No secrets are committed

---

# 🚀 Development Roadmap

The **Internship Recommendation** backend is designed around a **30-Day Development Plan**.

### Week 1

Foundation

* Project setup

* Prisma schema

* Better Auth

* Shared utilities

* User profile CRUD

---

### Week 2

Core Features

* File uploads

* Resume parsing

* Portfolio CRUD

* Portfolio generation

---

### Week 3

AI Features

* Resume analysis

* About Me generation

* Project optimization

* AI Chat

* Analytics

---

### Week 4

Polish & Production Readiness

* PDF export

* Security hardening

* Rate limiting

* Error standardization

* Testing

* Deployment preparation

---

# 🤝 Support & Contribute

If you found this project helpful, consider giving it a ⭐ on GitHub.

Contributions, suggestions, and improvements are always welcome.
