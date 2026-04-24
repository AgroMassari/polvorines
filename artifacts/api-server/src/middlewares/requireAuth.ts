import type { Request, Response, NextFunction } from "express";
import { getAuth, clerkClient } from "@clerk/express";

export type Role = "operario" | "supervisor" | "oficial";

export interface AuthedRequest extends Request {
  userId?: string;
  userRole?: Role;
  userEmail?: string;
  userName?: string;
}

// Cache the "an oficial exists" check briefly to avoid an extra Clerk call per request once bootstrapped.
let oficialExistsUntil = 0;

async function ensureBootstrapOficial(
  userId: string,
  publicMetadata: Record<string, unknown> | undefined,
): Promise<boolean> {
  if (Date.now() < oficialExistsUntil) return false;
  try {
    const all = await clerkClient.users.getUserList({ limit: 100 });
    const list = Array.isArray(all) ? all : (all as any).data ?? [];
    const hasOficial = list.some(
      (u: any) => (u.publicMetadata?.role as string) === "oficial",
    );
    if (hasOficial) {
      oficialExistsUntil = Date.now() + 60_000; // cache for 60s
      return false;
    }
    await clerkClient.users.updateUserMetadata(userId, {
      publicMetadata: { ...(publicMetadata ?? {}), role: "oficial" },
    });
    oficialExistsUntil = Date.now() + 60_000;
    return true;
  } catch {
    return false;
  }
}

export function requireAuth() {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    const auth = getAuth(req);
    const userId = auth?.userId;
    if (!userId) {
      res.status(401).json({ error: "No autenticado" }); return;
    }
    try {
      const user = await clerkClient.users.getUser(userId);
      let role = (user.publicMetadata?.role as Role | undefined) ?? "operario";

      if (role !== "oficial") {
        const promoted = await ensureBootstrapOficial(userId, user.publicMetadata);
        if (promoted) role = "oficial";
      }
      req.userId = userId;
      req.userRole = role;
      req.userEmail = user.primaryEmailAddress?.emailAddress;
      req.userName =
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.username ||
        req.userEmail ||
        userId;
      next();
    } catch (err) {
      res.status(401).json({ error: "Usuario inválido" }); return;
    }
  };
}

export function requireRole(...allowed: Role[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.userRole || !allowed.includes(req.userRole)) {
      res
        .status(403)
        .json({ error: "Permisos insuficientes para esta acción" });
      return;
    }
    next();
  };
}
