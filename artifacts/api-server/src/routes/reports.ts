import { Router } from "express";
import { db, magazinesTable, materialsTable, movementsTable, transportsTable } from "@workspace/db";
import { eq, and, gte, lte } from "drizzle-orm";
import { stringify } from "csv-stringify/sync";
import PDFDocument from "pdfkit";
import { requireRole, type AuthedRequest } from "../middlewares/requireAuth";
import { alias } from "drizzle-orm/pg-core";

const router = Router();

router.use(requireRole("supervisor", "oficial"));

router.get("/reports/inventory.csv", async (req, res) => {
  const rows = await db
    .select({
      material: materialsTable,
      magazine: magazinesTable,
    })
    .from(materialsTable)
    .innerJoin(magazinesTable, eq(materialsTable.magazineId, magazinesTable.id));

  const data = rows.map((r) => ({
    lote: r.material.lotNumber,
    nombre: r.material.name,
    tipo: r.material.type,
    polvorin: r.magazine.name,
    cantidadKg: r.material.quantityKg,
    vencimiento: r.material.expiresAt.toLocaleDateString("es-AR"),
    proveedor: r.material.supplier,
    hazardClass: r.material.hazardClass,
    unNumber: r.material.unNumber,
  }));

  const csv = stringify(data, { header: true, columns: ["lote", "nombre", "tipo", "polvorin", "cantidadKg", "vencimiento", "proveedor", "hazardClass", "unNumber"] });
  const filename = `inventario_${new Date().toISOString().split("T")[0]}.csv`;
  
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send("\ufeff" + csv);
});

router.get("/reports/movements.csv", async (req, res) => {
  const { from, to } = req.query;
  const filters = [];
  if (from) filters.push(gte(movementsTable.occurredAt, new Date(from as string)));
  if (to) filters.push(lte(movementsTable.occurredAt, new Date(to as string)));

  const destMagazine = alias(magazinesTable, "dest_magazine");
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
    .where(filters.length > 0 ? and(...filters) : undefined);

  const data = rows.map((r) => ({
    fecha: r.mv.occurredAt.toLocaleDateString("es-AR"),
    tipo: r.mv.type,
    material: r.material.name,
    lote: r.material.lotNumber,
    cantidadKg: r.mv.quantityKg,
    polvorinOrigen: r.magazine.name,
    polvorinDestino: r.dest?.name || "",
    responsable: r.mv.performedBy,
    motivo: r.mv.reason || "",
  }));

  const csv = stringify(data, { header: true });
  const filename = `movimientos_${new Date().toISOString().split("T")[0]}.csv`;
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send("\ufeff" + csv);
});

router.get("/reports/transports.csv", async (req, res) => {
  const rows = await db
    .select({
      t: transportsTable,
      magazine: magazinesTable,
      material: materialsTable,
    })
    .from(transportsTable)
    .innerJoin(magazinesTable, eq(transportsTable.originMagazineId, magazinesTable.id))
    .innerJoin(materialsTable, eq(transportsTable.materialId, materialsTable.id));

  const data = rows.map((r) => ({
    remito: r.t.remitoNumber,
    fecha: r.t.scheduledAt.toLocaleDateString("es-AR"),
    origen: r.magazine.name,
    destino: r.t.destination,
    material: r.material.name,
    cantidadKg: r.t.quantityKg,
    vehiculo: r.t.vehiclePlate,
    conductor: r.t.driverName,
    estado: r.t.status,
  }));

  const csv = stringify(data, { header: true });
  const filename = `transportes_${new Date().toISOString().split("T")[0]}.csv`;
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send("\ufeff" + csv);
});

router.get("/reports/compliance.pdf", async (req: AuthedRequest, res) => {
  const { from, to } = req.query;
  const doc = new PDFDocument({ margin: 50 });
  const filename = `reporte_cumplimiento_${new Date().toISOString().split("T")[0]}.pdf`;
  
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  doc.pipe(res);

  // Cover Page
  doc.fontSize(24).text("PolvorinControl", { align: "center" });
  doc.fontSize(18).text("Reporte de Cumplimiento", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Generado por: ${req.userName}`, { align: "center" });
  doc.text(`Fecha: ${new Date().toLocaleString("es-AR")}`, { align: "center" });
  if (from || to) {
    doc.text(`Periodo: ${from || "Inicio"} - ${to || "Hoy"}`, { align: "center" });
  }
  doc.addPage();

  // Section 1: Inventario Actual
  doc.fontSize(16).text("1. Inventario Actual", { underline: true });
  doc.moveDown();
  const magazines = await db.select().from(magazinesTable);
  for (const mag of magazines) {
    doc.fontSize(14).text(`Polvorín: ${mag.name} (${mag.code})`);
    const materials = await db.select().from(materialsTable).where(eq(materialsTable.magazineId, mag.id));
    let total = 0;
    for (const mat of materials) {
      doc.fontSize(10).text(`- ${mat.name} (Lote: ${mat.lotNumber}): ${mat.quantityKg} kg`);
      total += mat.quantityKg;
    }
    doc.text(`Total Polvorín: ${total} kg / Capacidad: ${mag.capacityKg} kg`);
    doc.moveDown();
  }

  // Section 2: Movimientos
  doc.fontSize(16).text("2. Movimientos del Periodo", { underline: true });
  doc.moveDown();
  const movFilters = [];
  if (from) movFilters.push(gte(movementsTable.occurredAt, new Date(from as string)));
  if (to) movFilters.push(lte(movementsTable.occurredAt, new Date(to as string)));
  const movements = await db.select().from(movementsTable).where(movFilters.length > 0 ? and(...movFilters) : undefined);
  movements.forEach(m => {
    doc.fontSize(10).text(`${m.occurredAt.toLocaleDateString("es-AR")} - ${m.type.toUpperCase()} - ${m.quantityKg} kg - Por: ${m.performedBy}`);
  });

  // Footer
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    doc.fontSize(8).text(`PolvorinControl S.A. - Página ${i + 1} de ${range.count}`, 50, 750, { align: "center" });
  }

  doc.end();
});

router.get("/reports/material-traceability/:materialId.pdf", async (req, res) => {
  const { materialId } = req.params;
  const doc = new PDFDocument({ margin: 50 });
  const filename = `trazabilidad_${materialId}_${new Date().toISOString().split("T")[0]}.pdf`;
  
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  doc.pipe(res);

  const [material] = await db.select().from(materialsTable).where(eq(materialsTable.id, materialId));
  if (!material) {
    doc.text("Material no encontrado");
    doc.end();
    return;
  }

  doc.fontSize(20).text(`Trazabilidad de Lote: ${material.lotNumber}`, { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Material: ${material.name}`);
  doc.text(`Tipo: ${material.type}`);
  doc.text(`Proveedor: ${material.supplier}`);
  doc.text(`Fecha Fabricación: ${material.manufactureDate.toLocaleDateString("es-AR")}`);
  doc.text(`Vencimiento: ${material.expiresAt.toLocaleDateString("es-AR")}`);
  doc.moveDown();

  doc.fontSize(16).text("Historial de Movimientos", { underline: true });
  const movements = await db.select().from(movementsTable).where(eq(movementsTable.materialId, materialId)).orderBy(movementsTable.occurredAt);
  movements.forEach(m => {
    doc.fontSize(10).text(`${m.occurredAt.toLocaleString("es-AR")} - ${m.type.toUpperCase()} - ${m.quantityKg} kg - Responsable: ${m.performedBy}`);
  });

  doc.end();
});

export default router;
