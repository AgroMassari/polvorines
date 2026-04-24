import { Router } from "express";
import { clerkClient } from "@clerk/express";
import { requireRole, type Role } from "../middlewares/requireAuth";
import { z } from "zod";

const router = Router();

router.use(requireRole("oficial"));

router.get("/users", async (req, res) => {
  const users = await clerkClient.users.getUserList({ limit: 100 });
  const result = users.data.map((u) => ({
    id: u.id,
    email: u.primaryEmailAddress?.emailAddress,
    name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || u.id,
    role: (u.publicMetadata?.role as Role) || "operario",
    createdAt: new Date(u.createdAt).toISOString(),
  }));
  res.json(result);
});

router.patch("/users/:id/role", async (req, res) => {
  const { id } = req.params;
  const roleSchema = z.enum(["operario", "supervisor", "oficial"]);
  const parsed = roleSchema.safeParse(req.body?.role);

  if (!parsed.success) {
    res.status(400).json({ error: "Rol inválido" }); return;
  }

  try {
    const existing = await clerkClient.users.getUser(id);
    const user = await clerkClient.users.updateUserMetadata(id, {
      publicMetadata: { ...(existing.publicMetadata ?? {}), role: parsed.data },
    });

    res.json({
      id: user.id,
      email: user.primaryEmailAddress?.emailAddress ?? "",
      name:
        [user.firstName, user.lastName].filter(Boolean).join(" ") ||
        user.username ||
        user.id,
      role: (user.publicMetadata?.role as string) ?? parsed.data,
      createdAt: new Date(user.createdAt).toISOString(),
    });
  } catch (err: any) {
    res
      .status(400)
      .json({ error: err?.message ?? "No se pudo actualizar el rol" });
  }
});

export default router;
