import { Router, type IRouter } from "express";
import { and, desc, eq, type SQL } from "drizzle-orm";
import { db, magazinesTable, materialsTable, transportsTable } from "@workspace/db";
import { CreateTransportBody, UpdateTransportBody } from "@workspace/api-zod";
import { serializeTransport } from "../lib/serializers";

import { requireRole, type AuthedRequest } from "../middlewares/requireAuth";
import { z } from "zod";

const router: IRouter = Router();

function generateRemitoNumber(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(Math.random() * 100000).toString().padStart(5, "0");
  return `R-${yyyy}${mm}-${rand}`;
}

router.get("/transports", async (req, res): Promise<void> => {
  const filters: SQL[] = [];
  const status = typeof req.query["status"] === "string" ? req.query["status"] : undefined;
  if (status) filters.push(eq(transportsTable.status, status));
  const where = filters.length ? and(...filters) : undefined;

  const rows = await db
    .select({ t: transportsTable, magazine: magazinesTable, material: materialsTable })
    .from(transportsTable)
    .innerJoin(magazinesTable, eq(transportsTable.originMagazineId, magazinesTable.id))
    .innerJoin(materialsTable, eq(transportsTable.materialId, materialsTable.id))
    .where(where)
    .orderBy(desc(transportsTable.scheduledAt));

  res.json(rows.map((r) => serializeTransport(r.t, r.magazine.name, r.material.name)));
});

router.post("/transports", requireRole("supervisor", "oficial"), async (req: AuthedRequest, res): Promise<void> => {
  const parsed = CreateTransportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data = parsed.data;
  const [origin] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, data.originMagazineId));
  if (!origin) {
    res.status(400).json({ error: "Polvorín de origen no encontrado" });
    return;
  }
  const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, data.materialId));
  if (!material) {
    res.status(400).json({ error: "Material no encontrado" });
    return;
  }
  const [t] = await db.insert(transportsTable).values({
    remitoNumber: generateRemitoNumber(),
    originMagazineId: data.originMagazineId,
    destination: data.destination,
    materialId: data.materialId,
    quantityKg: data.quantityKg,
    vehiclePlate: data.vehiclePlate,
    driverName: data.driverName,
    driverLicense: data.driverLicense ?? null,
    escortInfo: data.escortInfo ?? null,
    status: "scheduled",
    scheduledAt: new Date(data.scheduledAt),
    notes: data.notes ?? null,
    createdByUserId: req.userId,
  }).returning();
  res.status(201).json(serializeTransport(t, origin.name, material.name));
});

router.patch("/transports/:id/location", async (req: AuthedRequest, res): Promise<void> => {
  const id = String(req.params.id);
  const locationSchema = z.object({
    latitude: z.number(),
    longitude: z.number(),
  });
  const parsed = locationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Ubicación inválida" });
    return;
  }
  const [t] = await db.update(transportsTable).set({
    currentLatitude: parsed.data.latitude,
    currentLongitude: parsed.data.longitude,
    locationUpdatedAt: new Date(),
  }).where(eq(transportsTable.id, id)).returning();

  if (!t) {
    res.status(404).json({ error: "Transporte no encontrado" });
    return;
  }
  const [origin] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, t.originMagazineId));
  const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, t.materialId));
  res.json(serializeTransport(t, origin?.name ?? "", material?.name ?? ""));
});

router.patch("/transports/:id", requireRole("supervisor", "oficial"), async (req, res): Promise<void> => {
  const id = String(req.params.id);
  const parsed = UpdateTransportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const data: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) data["status"] = parsed.data.status;
  if (parsed.data.notes !== undefined) data["notes"] = parsed.data.notes;
  if (parsed.data.departedAt !== undefined) {
    data["departedAt"] = parsed.data.departedAt ? new Date(parsed.data.departedAt) : null;
  }
  if (parsed.data.deliveredAt !== undefined) {
    data["deliveredAt"] = parsed.data.deliveredAt ? new Date(parsed.data.deliveredAt) : null;
  }
  // Auto-stamp timestamps based on status transitions if not supplied
  if (parsed.data.status === "in_transit" && data["departedAt"] === undefined) {
    data["departedAt"] = new Date();
  }
  if (parsed.data.status === "delivered" && data["deliveredAt"] === undefined) {
    data["deliveredAt"] = new Date();
  }

  const [t] = await db.update(transportsTable).set(data).where(eq(transportsTable.id, id)).returning();
  if (!t) {
    res.status(404).json({ error: "Transporte no encontrado" });
    return;
  }
  const [origin] = await db.select().from(magazinesTable).where(eq(magazinesTable.id, t.originMagazineId));
  const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, t.materialId));
  res.json(serializeTransport(t, origin?.name ?? "", material?.name ?? ""));
});

export default router;
