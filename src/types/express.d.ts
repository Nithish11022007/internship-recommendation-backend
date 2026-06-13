import type { auth } from "@/providers/auth.js";

type SessionUser = typeof auth.$Infer.Session.user;

declare global {
  namespace Express {
    interface Request {
      user?: SessionUser;
    }
  }
}
