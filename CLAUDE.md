# CLAUDE.md — AI Portfolio Builder Backend

## Project Overview

Modular monolithic backend for an **AI Portfolio Builder Platform**.

Built with:

* Node.js
* Express.js
* TypeScript
* PostgreSQL
* Prisma ORM
* Better Auth
* LangChain
* OpenAI / Groq
* Zod
* Biome
* Multer
* PDFKit
* Puppeteer

The platform allows users to upload resumes, generate AI-powered portfolios, analyze resumes, chat with an AI assistant, export portfolios as PDFs, and track portfolio analytics.

---

## Commands

```bash
pnpm dev              # Start dev server (tsx watch)

pnpm build            # Compile TypeScript → dist/

pnpm start            # Run compiled build

pnpm prisma generate  # Generate Prisma Client

pnpm prisma migrate dev # Run DB migrations

pnpm prisma studio    # Open Prisma Studio GUI

pnpm check            # Biome lint + format check

pnpm check:fix        # Auto-fix Biome issues

pnpm lint             # Lint only

pnpm format           # Format only
```

### Before every PR

```bash
pnpm check && pnpm build
```

---

## Architecture

### Modular Monolith — Feature-Based Architecture

Project follows:

> **Feature Ownership Pattern**

Every feature owns its complete business logic.

If code is used by only one feature:

```txt
Keep it inside feature
```

If shared across features:

```txt
Move to shared root folders
```

---

## Project Structure

```txt
src/
│
├── config/              # App configuration
│   ├── env.ts
│   ├── openai.ts
│   └── auth.ts
│
├── constants/           # Shared constants
│
├── middleware/          # Global middleware
│   ├── auth-middleware.ts
│   ├── error-middleware.ts
│   └── rate-limit.ts
│
├── providers/           # External integrations
│   └── langchain.ts
│
├── database/            # Prisma singleton
│   ├── prisma.ts
│   └── index.ts
│
├── schemas/             # Shared Zod schemas
│
├── services/            # Shared reusable services
│
├── types/               # Shared TS types
│   └── express.d.ts
│
├── utils/               # Shared helper functions
│   ├── app-error.ts
│   └── async-handler.ts
│
├── features/
│
│   ├── authentication/
│   ├── users/
│   ├── resume/
│   ├── portfolio/
│   ├── ai-content/
│   ├── ai-chat/
│   ├── analytics/
│   ├── file-upload/
│   └── pdf-export/
│
├── app.ts
└── server.ts

prisma/
├── schema.prisma
└── migrations/
```

---

## Feature Module Structure

Every feature follows:

```txt
features/<feature-name>/
│
├── controllers/
│   └── <feature>-controller.ts
│
├── routes/
│   └── <feature>-routes.ts
│
├── services/
│   └── <feature>-service.ts
│
├── schemas/
│   └── <action>-schema.ts
│
├── prompts/             # AI features only
│
├── templates/           # Portfolio feature only
│
├── types/
│   └── <feature>.types.ts
│
└── utils/
```

Example:

```txt
features/portfolio/
│
├── controllers/
│   └── portfolio-controller.ts
│
├── routes/
│   └── portfolio-routes.ts
│
├── services/
│   ├── portfolio-service.ts
│   └── portfolio-generation-service.ts
│
├── prompts/
│   ├── generate-portfolio.prompt.ts
│   └── improve-about.prompt.ts
│
├── templates/
│
├── schemas/
│
├── types/
│
└── utils/
```

---

## Request Flow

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
Provider (LangChain/OpenAI)
   ↓
Prisma ORM
   ↓
PostgreSQL
   ↓
Response
```

---

## AI Architecture

### LangChain Chains Only

This project intentionally avoids:

```txt
AI Agents
```

Reason:

Portfolio workflows are deterministic.

Example:

```txt
Resume Upload
      ↓
Resume Parsing
      ↓
Portfolio Generation
      ↓
Save Portfolio
```

Using agents would introduce:

* Higher cost
* More complexity
* Harder debugging
* Unpredictable behavior

Instead use:

```txt
PromptTemplate
      ↓
ChatOpenAI
      ↓
StructuredOutputParser
```

---

## Prompt Rules

AI prompts must NEVER be hardcoded inside services.

Bad:

```ts
const prompt = `
Generate portfolio...
`
```

Good:

```txt
prompts/
├── generate-portfolio.prompt.ts
```

Services should import prompts.

Example:

```ts
import { portfolioPrompt } from "../prompts/generate-portfolio.prompt";
```

---

## Controller Rules

Controllers should ONLY:

* Receive request
* Validate request
* Call service
* Return response

Controllers should NEVER:

❌ Query Prisma

❌ Call OpenAI

❌ Contain business logic

❌ Contain prompt logic

Bad:

```ts
await prisma.user.findUnique()
```

inside controller.

---

## Service Rules

Services contain:

* Business logic
* Prisma queries
* OpenAI calls
* LangChain chains
* Data transformation
* Portfolio generation logic

Example:

```ts
await prisma.portfolio.create()
```

belongs in service.

---

## Database Rules

All DB access must happen through:

```txt
Prisma ORM
```

Rules:

✅ Use Prisma Client

✅ Use migrations

✅ Keep DB queries in services

❌ No raw SQL unless absolutely necessary

❌ No Prisma inside controllers

After schema changes:

```bash
pnpm prisma generate

pnpm prisma migrate dev
```

---

## Error Handling

Always use:

```ts
AppError
```

Example:

```ts
throw new AppError(
  "Portfolio not found",
  404
);
```

Never do:

```ts
res.status(500).json({
  error: "Something failed"
});
```

inside services.

Global middleware handles errors.

---

## Validation Rules

All request data must be validated using:

```txt
Zod
```

Validate:

* Body
* Params
* Query
* Environment variables

Example:

```ts
const uploadResumeSchema =
  z.object({
    file: z.string()
  });
```

Controllers should never trust request data.

---

## TypeScript Rules

### Never use:

```ts
any
```

Prefer:

```ts
unknown
```

or proper typing.

Always:

* Use strict typing
* Reuse shared types
* Keep feature types local

---

## Import Order

Follow:

```txt
Node modules
↓
Third-party packages
↓
Internal aliases (@/)
↓
Relative imports
```

Example:

```ts
import fs from "node:fs";

import express from "express";
import { z } from "zod";

import { prisma } from "@/database/prisma";

import "./file";
```

---

## Naming Conventions

| Artifact    | Convention             |
| ----------- | ---------------------- |
| Files       | `kebab-case.ts`        |
| Controllers | `<name>-controller.ts` |
| Services    | `<name>-service.ts`    |
| Routes      | `<name>-routes.ts`     |
| Schemas     | `<action>-schema.ts`   |
| Types       | `<feature>.types.ts`   |
| Prompts     | `<action>.prompt.ts`   |

---

## Environment Variables

Required:

```env
NODE_ENV=development

PORT=3000

DATABASE_URL="postgresql://postgres:password@localhost:5432/ai-portfolio-builder-db"

BETTER_AUTH_SECRET="your-secret"

BETTER_AUTH_URL="http://localhost:3000"

OPENAI_API_KEY="your-openai-key"

GROQ_API_KEY="your-groq-key"

OPENAI_MODEL="gpt-4o-mini"

CLIENT_URL="http://localhost:5173"
```

`src/config/env.ts`

must validate env variables at startup.

Application should crash if required envs are missing.

---

## Security Rules

Always:

✅ Validate requests

✅ Sanitize inputs

✅ Use Helmet

✅ Use Rate Limiting

✅ Protect AI routes

✅ Restrict uploads to PDF

✅ Validate file size

Never:

❌ Commit `.env`

❌ Trust incoming input

❌ Allow unrestricted uploads

---

## Resume Upload Rules

Allowed file type:

```txt
PDF only
```

Max file size:

```txt
5 MB
```

Upload flow:

```txt
Upload
   ↓
Multer
   ↓
Validation
   ↓
uploads/
   ↓
pdf-parse
   ↓
rawText
   ↓
Database
```

---

## Portfolio Generation Flow

```txt
Resume PDF
      ↓
Text Extraction
      ↓
Prompt Template
      ↓
LangChain Chain
      ↓
OpenAI/Groq
      ↓
Structured JSON
      ↓
Save Portfolio
```

---

## Health Check

Public route:

```http
GET /api/health
```

Returns:

* server uptime
* environment
* API status

No auth required.
