import { Router, type IRouter } from "express";
import { and, desc, eq, sum } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, magazinesTable, materialsTable, movementsTable, transportsTable } from "@workspace/db";
import { serializeMovement } from "../lib/serializers";

const router: IRouter = Router();

const DAY_MS = 24 * 60 * 60 * 1000;

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const magazines = await db.select().from(magazinesTable);
  const materials = await db.select().from(materialsTable);
  const transports = await db.select().from(transportsTable);

  const totalMagazines = magazines.length;
  const activeMagazines = magazines.filter((m) => m.status === "active").length;
  const totalMaterialKg = materials.reduce((acc, x) => acc + x.quantityKg, 0);
  const totalMaterials = materials.length;
  const activeTransports = transports.filter((t) => t.status === "in_transit" || t.status === "scheduled").length;

  const totalCapacity = magazines.reduce((acc, x) => acc + x.capacityKg, 0);
  const capacityUtilization = totalCapacity > 0 ? totalMaterialKg / totalCapacity : 0;

  const now = new Date();
  let criticalAlerts = 0;
  let warningAlerts = 0;
  for (const m of magazines) {
    const days = Math.floor((m.licenseExpiresAt.getTime() - now.getTime()) / DAY_MS);
    if (days < 0 || days <= 7) criticalAlerts++;
    else if (days <= 30) warningAlerts++;
    const used = materials.filter((x) => x.magazineId === m.id).reduce((a, x) => a + x.quantityKg, 0);
    const u = m.capacityKg > 0 ? used / m.capacityKg : 0;
    if (u >= 1) criticalAlerts++;
    else if (u >= 0.85) warningAlerts++;
  }
  for (const mat of materials) {
    const days = Math.floor((mat.expiresAt.getTime() - now.getTime()) / DAY_MS);
    if (days < 0 || days <= 7) criticalAlerts++;
    else if (days <= 30) warningAlerts++;
  }

  res.json({
    totalMagazines,
    activeMagazines,
    totalMaterialKg,
    totalMaterials,
    activeTransports,
    criticalAlerts,
    warningAlerts,
    capacityUtilization,
  });
});

const destMagazine = alias(magazinesTable, "dest_magazine");

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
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
    .orderBy(desc(movementsTable.occurredAt))
    .limit(15);
  res.json(rows.map((r) => serializeMovement(r.mv, r.material.name, r.magazine.name, r.dest?.name ?? null)));
});

router.get("/dashboard/capacity", async (_req, res): Promise<void> => {
  const magazines = await db.select().from(magazinesTable);
  const result = [];
  for (const m of magazines) {
    const [row] = await db
      .select({ total: sum(materialsTable.quantityKg) })
      .from(materialsTable)
      .where(eq(materialsTable.magazineId, m.id));
    const used = Number(row?.total ?? 0);
    result.push({
      magazineId: m.id,
      magazineName: m.name,
      capacityKg: m.capacityKg,
      usedKg: used,
      utilization: m.capacityKg > 0 ? used / m.capacityKg : 0,
    });
  }
  res.json(result);
});

router.get("/dashboard/material-by-type", async (_req, res): Promise<void> => {
  const materials = await db.select().from(materialsTable);
  const map = new Map<string, { totalKg: number; count: number }>();
  for (const m of materials) {
    const cur = map.get(m.type) ?? { totalKg: 0, count: 0 };
    cur.totalKg += m.quantityKg;
    cur.count += 1;
    map.set(m.type, cur);
  }
  const result = Array.from(map.entries()).map(([type, v]) => ({ type, totalKg: v.totalKg, count: v.count }));
  result.sort((a, b) => b.totalKg - a.totalKg);
  res.json(result);
});

router.get("/reports/traceability/:materialId", async (req, res): Promise<void> => {
  const materialId = String(req.params.materialId);
  const [row] = await db
    .select({ material: materialsTable, magazine: magazinesTable })
    .from(materialsTable)
    .innerJoin(magazinesTable, eq(materialsTable.magazineId, magazinesTable.id))
    .where(eq(materialsTable.id, materialId));
  if (!row) {
    res.status(404).json({ error: "Material no encontrado" });
    return;
  }
  const material = {
    id: row.material.id,
    lotNumber: row.material.lotNumber,
    name: row.material.name,
    type: row.material.type,
    hazardClass: row.material.hazardClass,
    quantityKg: row.material.quantityKg,
    unitCount: row.material.unitCount,
    magazineId: row.material.magazineId,
    magazineName: row.magazine.name,
    supplier: row.material.supplier,
    manufactureDate: row.material.manufactureDate.toISOString(),
    expiresAt: row.material.expiresAt.toISOString(),
    unNumber: row.material.unNumber,
    notes: row.material.notes,
    createdAt: row.material.createdAt.toISOString(),
  };

  const movRows = await db
    .select({
      mv: movementsTable,
      magazine: magazinesTable,
      dest: destMagazine,
    })
    .from(movementsTable)
    .innerJoin(magazinesTable, eq(movementsTable.magazineId, magazinesTable.id))
    .leftJoin(destMagazine, eq(movementsTable.destinationMagazineId, destMagazine.id))
    .where(eq(movementsTable.materialId, materialId))
    .orderBy(desc(movementsTable.occurredAt));
  const movements = movRows.map((r) =>
    serializeMovement(r.mv, row.material.name, r.magazine.name, r.dest?.name ?? null),
  );

  const transports = await db
    .select({ t: transportsTable, magazine: magazinesTable })
    .from(transportsTable)
    .innerJoin(magazinesTable, eq(transportsTable.originMagazineId, magazinesTable.id))
    .where(and(eq(transportsTable.materialId, materialId)))
    .orderBy(desc(transportsTable.scheduledAt));
  const tList = transports.map((r) => ({
    id: r.t.id,
    remitoNumber: r.t.remitoNumber,
    originMagazineId: r.t.originMagazineId,
    originMagazineName: r.magazine.name,
    destination: r.t.destination,
    materialId: r.t.materialId,
    materialName: row.material.name,
    quantityKg: r.t.quantityKg,
    vehiclePlate: r.t.vehiclePlate,
    driverName: r.t.driverName,
    driverLicense: r.t.driverLicense,
    escortInfo: r.t.escortInfo,
    status: r.t.status,
    scheduledAt: r.t.scheduledAt.toISOString(),
    departedAt: r.t.departedAt ? r.t.departedAt.toISOString() : null,
    deliveredAt: r.t.deliveredAt ? r.t.deliveredAt.toISOString() : null,
    notes: r.t.notes,
    createdAt: r.t.createdAt.toISOString(),
  }));

  res.json({ material, movements, transports: tList });
});

export default router;
