import { Router, type IRouter } from "express";
import { and, desc, eq, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, magazinesTable, materialsTable, movementsTable } from "@workspace/db";
import { CreateMovementBody } from "@workspace/api-zod";
import { serializeMovement } from "../lib/serializers";

import { requireRole, type AuthedRequest } from "../middlewares/requireAuth";

const router: IRouter = Router();

const destMagazine = alias(magazinesTable, "dest_magazine");

router.get("/movements", async (req, res): Promise<void> => {
  const filters: SQL[] = [];
  const magazineId = typeof req.query["magazineId"] === "string" ? req.query["magazineId"] : undefined;
  const materialId = typeof req.query["materialId"] === "string" ? req.query["materialId"] : undefined;
  const limitRaw = typeof req.query["limit"] === "string" ? Number(req.query["limit"]) : 50;
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 500) : 50;
  if (magazineId) filters.push(eq(movementsTable.magazineId, magazineId));
  if (materialId) filters.push(eq(movementsTable.materialId, materialId));
  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({
      mv: movementsTable,
      material: materialsTable,
      magazine: magazinesTable,
      dest: destMagazine,
    })
    .from(movementsTable)
    .innerJoin(materialsTable, eq(movementsTable.materialId, materialsTable.id))
    .innerJoin(magazinesTable, eq(movementsTable.magazineId, magazinesTable.id))
    .leftJoin(destMagazine, eq(movementsTable.destinationMagazineId, destMagazine.id))
    .where(where)
    .orderBy(desc(movementsTable.occurredAt))
    .limit(limit);

  res.json(
    rows.map((r) =>
      serializeMovement(r.mv, r.material.name, r.magazine.name, r.dest?.name ?? null),
    ),
  );
});

router.post("/movements", requireRole("operario", "supervisor", "oficial"), async (req: AuthedRequest, res): Promise<void> => {
  const parsed = CreateMovementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, data.materialId));
  if (!material) {
    res.status(400).json({ error: "Material no encontrado" });
    return;
  }
  const [magazine] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, data.magazineId));
  if (!magazine) {
    res.status(400).json({ error: "Polvorín no encontrado" });
    return;
  }
  let destName: string | null = null;
  if (data.type === "transfer" && data.destinationMagazineId) {
    const [dest] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, data.destinationMagazineId));
    if (!dest) {
      res.status(400).json({ error: "Polvorín de destino no encontrado" });
      return;
    }
    destName = dest.name;
  }

  // Adjust material quantity & magazine
  if (data.type === "entry") {
    await db.update(materialsTable)
      .set({ quantityKg: material.quantityKg + data.quantityKg })
      .where(eq(materialsTable.id, material.id));
  } else if (data.type === "exit") {
    await db.update(materialsTable)
      .set({ quantityKg: Math.max(0, material.quantityKg - data.quantityKg) })
      .where(eq(materialsTable.id, material.id));
  } else if (data.type === "transfer" && data.destinationMagazineId) {
    await db.update(materialsTable)
      .set({ magazineId: data.destinationMagazineId })
      .where(eq(materialsTable.id, material.id));
  }

  const [mv] = await db.insert(movementsTable).values({
    type: data.type,
    materialId: data.materialId,
    quantityKg: data.quantityKg,
    magazineId: data.magazineId,
    destinationMagazineId: data.destinationMagazineId ?? null,
    performedBy: data.performedBy || req.userName || "Sistema",
    performedByUserId: req.userId,
    reason: data.reason ?? null,
    occurredAt: new Date(data.occurredAt),
  }).returning();

  res.status(201).json(
    serializeMovement(mv, material.name, magazine.name, destName),
  );
});

export default router;
