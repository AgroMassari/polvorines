import { Router, type IRouter } from "express";
import { eq, sum } from "drizzle-orm";
import { db, magazinesTable, materialsTable } from "@workspace/db";
import {
  CreateMagazineBody,
  UpdateMagazineBody,
} from "@workspace/api-zod";
import { serializeMagazine, serializeMaterial } from "../lib/serializers";
import { requireRole } from "../middlewares/requireAuth";

const router: IRouter = Router();

async function getMagazineUsage(magazineId: string): Promise<number> {
  const [row] = await db
    .select({ total: sum(materialsTable.quantityKg) })
    .from(materialsTable)
    .where(eq(materialsTable.magazineId, magazineId));
  return Number(row?.total ?? 0);
}

router.get("/magazines", async (_req, res): Promise<void> => {
  const magazines = await db.select().from(magazinesTable).orderBy(magazinesTable.name);
  const result = await Promise.all(
    magazines.map(async (m) => serializeMagazine({ ...m, usedKg: await getMagazineUsage(m.id) })),
  );
  res.json(result);
});

router.post("/magazines", requireRole("supervisor", "oficial"), async (req, res): Promise<void> => {
  const parsed = CreateMagazineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [m] = await db.insert(magazinesTable).values({
    ...parsed.data,
    licenseExpiresAt: new Date(parsed.data.licenseExpiresAt),
  }).returning();
  res.status(201).json(serializeMagazine({ ...m, usedKg: 0 }));
});

router.get("/magazines/:id", async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const [m] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, id));
  if (!m) {
    res.status(404).json({ error: "Polvorín no encontrado" });
    return;
  }
  const materials = await db.select().from(materialsTable).where(eq(materialsTable.magazineId, id));
  const used = materials.reduce((acc, x) => acc + x.quantityKg, 0);
  res.json({
    ...serializeMagazine({ ...m, usedKg: used }),
    materials: materials.map((mat) => serializeMaterial(mat, m.name)),
  });
});

router.patch("/magazines/:id", requireRole("supervisor", "oficial"), async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const parsed = UpdateMagazineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.licenseExpiresAt) {
    data["licenseExpiresAt"] = new Date(parsed.data.licenseExpiresAt);
  }
  const [m] = await db.update(magazinesTable).set(data).where(eq(magazinesTable.id, id)).returning();
  if (!m) {
    res.status(404).json({ error: "Polvorín no encontrado" });
    return;
  }
  const usedKg = await getMagazineUsage(id);
  res.json(serializeMagazine({ ...m, usedKg }));
});

router.delete("/magazines/:id", requireRole("oficial"), async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const [m] = await db.delete(magazinesTable).where(eq(magazinesTable.id, id)).returning();
  if (!m) {
    res.status(404).json({ error: "Polvorín no encontrado" });
    return;
  }
  res.sendStatus(204);
});

export default router;
