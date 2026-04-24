import { Router, type IRouter } from "express";
import { db, magazinesTable, materialsTable, transportsTable } from "@workspace/db";
import { sum, eq } from "drizzle-orm";

const router: IRouter = Router();

const DAY_MS = 24 * 60 * 60 * 1000;

router.get("/alerts", async (_req, res): Promise<void> => {
  const now = new Date();
  const alerts: Array<{
    id: string;
    severity: "info" | "warning" | "critical";
    category: "license_expiry" | "material_expiry" | "capacity" | "transport" | "other";
    title: string;
    description: string;
    relatedId: string | null;
    relatedType: string | null;
    createdAt: string;
  }> = [];

  const magazines = await db.select().from(magazinesTable);
  for (const m of magazines) {
    const days = Math.floor((m.licenseExpiresAt.getTime() - now.getTime()) / DAY_MS);
    if (days < 0) {
      alerts.push({
        id: `lic-${m.id}`,
        severity: "critical",
        category: "license_expiry",
        title: `Habilitación vencida: ${m.name}`,
        description: `La habilitación del polvorín ${m.code} venció hace ${Math.abs(days)} días.`,
        relatedId: m.id,
        relatedType: "magazine",
        createdAt: now.toISOString(),
      });
    } else if (days <= 30) {
      alerts.push({
        id: `lic-${m.id}`,
        severity: days <= 7 ? "critical" : "warning",
        category: "license_expiry",
        title: `Habilitación próxima a vencer: ${m.name}`,
        description: `La habilitación vence en ${days} día${days === 1 ? "" : "s"}.`,
        relatedId: m.id,
        relatedType: "magazine",
        createdAt: now.toISOString(),
      });
    }

    const [usageRow] = await db
      .select({ total: sum(materialsTable.quantityKg) })
      .from(materialsTable)
      .where(eq(materialsTable.magazineId, m.id));
    const used = Number(usageRow?.total ?? 0);
    const utilization = m.capacityKg > 0 ? used / m.capacityKg : 0;
    if (utilization >= 1) {
      alerts.push({
        id: `cap-${m.id}`,
        severity: "critical",
        category: "capacity",
        title: `Capacidad excedida: ${m.name}`,
        description: `Almacenado ${used.toFixed(1)} kg sobre una capacidad de ${m.capacityKg} kg.`,
        relatedId: m.id,
        relatedType: "magazine",
        createdAt: now.toISOString(),
      });
    } else if (utilization >= 0.85) {
      alerts.push({
        id: `cap-${m.id}`,
        severity: "warning",
        category: "capacity",
        title: `Capacidad alta: ${m.name}`,
        description: `Utilización al ${(utilization * 100).toFixed(0)}% (${used.toFixed(1)} de ${m.capacityKg} kg).`,
        relatedId: m.id,
        relatedType: "magazine",
        createdAt: now.toISOString(),
      });
    }
  }

  const materials = await db.select().from(materialsTable);
  for (const mat of materials) {
    const days = Math.floor((mat.expiresAt.getTime() - now.getTime()) / DAY_MS);
    if (days < 0) {
      alerts.push({
        id: `mat-${mat.id}`,
        severity: "critical",
        category: "material_expiry",
        title: `Material vencido: ${mat.name}`,
        description: `Lote ${mat.lotNumber} venció hace ${Math.abs(days)} días.`,
        relatedId: mat.id,
        relatedType: "material",
        createdAt: now.toISOString(),
      });
    } else if (days <= 30) {
      alerts.push({
        id: `mat-${mat.id}`,
        severity: days <= 7 ? "critical" : "warning",
        category: "material_expiry",
        title: `Material próximo a vencer: ${mat.name}`,
        description: `Lote ${mat.lotNumber} vence en ${days} día${days === 1 ? "" : "s"}.`,
        relatedId: mat.id,
        relatedType: "material",
        createdAt: now.toISOString(),
      });
    }
  }

  const transports = await db.select().from(transportsTable);
  for (const t of transports) {
    if (t.status === "in_transit") {
      alerts.push({
        id: `trn-${t.id}`,
        severity: "info",
        category: "transport",
        title: `Transporte en curso: ${t.remitoNumber}`,
        description: `Vehículo ${t.vehiclePlate} hacia ${t.destination}.`,
        relatedId: t.id,
        relatedType: "transport",
        createdAt: now.toISOString(),
      });
    } else if (t.status === "scheduled" && t.scheduledAt.getTime() < now.getTime()) {
      alerts.push({
        id: `trn-${t.id}`,
        severity: "warning",
        category: "transport",
        title: `Transporte demorado: ${t.remitoNumber}`,
        description: `Programado para ${t.scheduledAt.toLocaleDateString("es-AR")} y aún no salió.`,
        relatedId: t.id,
        relatedType: "transport",
        createdAt: now.toISOString(),
      });
    }
  }

  // Sort: critical > warning > info
  const order = { critical: 0, warning: 1, info: 2 };
  alerts.sort((a, b) => order[a.severity] - order[b.severity]);

  res.json(alerts);
});

export default router;
