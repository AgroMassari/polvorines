import { Router, type IRouter } from "express";
import { and, eq, ilike, or, type SQL } from "drizzle-orm";
import { db, magazinesTable, materialsTable } from "@workspace/db";
import { CreateMaterialBody, UpdateMaterialBody } from "@workspace/api-zod";
import { serializeMaterial } from "../lib/serializers";
import { requireRole } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.get("/materials", async (req, res): Promise<void> => {
  const filters: SQL[] = [];
  const magazineId = typeof req.query["magazineId"] === "string" ? req.query["magazineId"] : undefined;
  const search = typeof req.query["search"] === "string" ? req.query["search"] : undefined;
  if (magazineId) filters.push(eq(materialsTable.magazineId, magazineId));
  if (search) {
    const like = `%${search}%`;
    const cond = or(
      ilike(materialsTable.name, like),
      ilike(materialsTable.lotNumber, like),
      ilike(materialsTable.supplier, like),
    );
    if (cond) filters.push(cond);
  }
  const where = filters.length ? and(...filters) : undefined;
  const rows = await db
    .select({ material: materialsTable, magazine: magazinesTable })
    .from(materialsTable)
    .innerJoin(magazinesTable, eq(materialsTable.magazineId, magazinesTable.id))
    .where(where)
    .orderBy(materialsTable.createdAt);
  res.json(rows.map((r) => serializeMaterial(r.material, r.magazine.name)));
});

router.post("/materials", requireRole("supervisor", "oficial"), async (req, res): Promise<void> => {
  const parsed = CreateMaterialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [mag] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, parsed.data.magazineId));
  if (!mag) {
    res.status(400).json({ error: "Polvorín no encontrado" });
    return;
  }
  const [m] = await db.insert(materialsTable).values({
    ...parsed.data,
    manufactureDate: new Date(parsed.data.manufactureDate),
    expiresAt: new Date(parsed.data.expiresAt),
  }).returning();
  res.status(201).json(serializeMaterial(m, mag.name));
});

router.get("/materials/:id", async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const [row] = await db
    .select({ material: materialsTable, magazine: magazinesTable })
    .from(materialsTable)
    .innerJoin(magazinesTable, eq(materialsTable.magazineId, magazinesTable.id))
    .where(eq(materialsTable.id, id));
  if (!row) {
    res.status(404).json({ error: "Material no encontrado" });
    return;
  }
  res.json(serializeMaterial(row.material, row.magazine.name));
});

router.patch("/materials/:id", requireRole("supervisor", "oficial"), async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const parsed = UpdateMaterialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.manufactureDate) data["manufactureDate"] = new Date(parsed.data.manufactureDate);
  if (parsed.data.expiresAt) data["expiresAt"] = new Date(parsed.data.expiresAt);
  const [m] = await db.update(materialsTable).set(data).where(eq(materialsTable.id, id)).returning();
  if (!m) {
    res.status(404).json({ error: "Material no encontrado" });
    return;
  }
  const [mag] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, m.magazineId));
  res.json(serializeMaterial(m, mag?.name ?? ""));
});

router.delete("/materials/:id", requireRole("oficial"), async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const [m] = await db.delete(materialsTable).where(eq(materialsTable.id, id)).returning();
  if (!m) {
    res.status(404).json({ error: "Material no encontrado" });
    return;
  }
  res.sendStatus(204);
});

export default router;
