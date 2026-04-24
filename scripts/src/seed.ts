import { db, magazinesTable, materialsTable, movementsTable, transportsTable } from "@workspace/db";

async function seed() {
  const existing = await db.select().from(magazinesTable);
  if (existing.length > 0) {
    console.log("Datos previos detectados, omitiendo seed.");
    process.exit(0);
  }

  const now = new Date();
  const day = (n: number) => new Date(now.getTime() + n * 24 * 60 * 60 * 1000);

  const [m1, m2, m3, m4] = await db.insert(magazinesTable).values([
    {
      name: "Polvorín Norte - Sierra Grande",
      code: "PN-SG-01",
      location: "Sierra Grande, Río Negro",
      capacityKg: 12000,
      status: "active",
      licenseNumber: "RENAR-2024-08812",
      licenseExpiresAt: day(180),
      manager: "Ing. Carolina Méndez",
      notes: "Polvorín principal de la operación minera norte.",
    },
    {
      name: "Polvorín Sur - Cerro Vanguardia",
      code: "PS-CV-02",
      location: "Cerro Vanguardia, Santa Cruz",
      capacityKg: 8000,
      status: "active",
      licenseNumber: "RENAR-2023-04417",
      licenseExpiresAt: day(22),
      manager: "Ing. Jorge Salgado",
      notes: "Habilitación próxima a renovación.",
    },
    {
      name: "Polvorín Yacimiento Loma Campana",
      code: "PY-LC-03",
      location: "Loma Campana, Neuquén",
      capacityKg: 5000,
      status: "active",
      licenseNumber: "RENAR-2024-12203",
      licenseExpiresAt: day(420),
      manager: "Téc. Marcela Riquelme",
      notes: "Operación de fracking - nitrato de amonio.",
    },
    {
      name: "Polvorín Auxiliar San Julián",
      code: "PA-SJ-04",
      location: "Puerto San Julián, Santa Cruz",
      capacityKg: 3000,
      status: "maintenance",
      licenseNumber: "RENAR-2024-09001",
      licenseExpiresAt: day(95),
      manager: "Téc. Pablo Arancibia",
      notes: "En mantenimiento programado de pararrayos.",
    },
  ]).returning();

  const [mat1, mat2, mat3, mat4, mat5, mat6, mat7] = await db.insert(materialsTable).values([
    {
      lotNumber: "DYN-2026-0117",
      name: "Dinamita Gelignita 65%",
      type: "dynamite",
      hazardClass: "1.1D",
      quantityKg: 2400,
      unitCount: 9600,
      magazineId: m1.id,
      supplier: "Famesa Explosivos",
      manufactureDate: day(-90),
      expiresAt: day(540),
      unNumber: "UN0081",
    },
    {
      lotNumber: "ANFO-2026-0042",
      name: "ANFO a granel",
      type: "anfo",
      hazardClass: "1.5D",
      quantityKg: 6500,
      magazineId: m1.id,
      supplier: "Enaex Argentina",
      manufactureDate: day(-30),
      expiresAt: day(360),
      unNumber: "UN0331",
    },
    {
      lotNumber: "EMU-2025-0918",
      name: "Emulsión bombeada Senatel",
      type: "emulsion",
      hazardClass: "1.5D",
      quantityKg: 4200,
      magazineId: m2.id,
      supplier: "Orica Mining Services",
      manufactureDate: day(-150),
      expiresAt: day(18),
      unNumber: "UN0332",
      notes: "Vencimiento próximo - planificar consumo.",
    },
    {
      lotNumber: "DET-2026-0033",
      name: "Detonadores eléctricos N°8",
      type: "detonator",
      hazardClass: "1.4B",
      quantityKg: 35,
      unitCount: 1500,
      magazineId: m2.id,
      supplier: "Austin Powder",
      manufactureDate: day(-60),
      expiresAt: day(720),
      unNumber: "UN0030",
    },
    {
      lotNumber: "BOOST-2026-0009",
      name: "Booster Pentolita 450g",
      type: "booster",
      hazardClass: "1.1D",
      quantityKg: 900,
      unitCount: 2000,
      magazineId: m3.id,
      supplier: "Famesa Explosivos",
      manufactureDate: day(-45),
      expiresAt: day(900),
      unNumber: "UN0042",
    },
    {
      lotNumber: "FUSE-2025-0211",
      name: "Mecha lenta de seguridad",
      type: "fuse",
      hazardClass: "1.4S",
      quantityKg: 120,
      unitCount: 3000,
      magazineId: m3.id,
      supplier: "Maxam Argentina",
      manufactureDate: day(-200),
      expiresAt: day(-3),
      unNumber: "UN0105",
      notes: "VENCIDO - dar de baja en próximo movimiento.",
    },
    {
      lotNumber: "ANFO-2026-0103",
      name: "ANFO encartuchado 75mm",
      type: "anfo",
      hazardClass: "1.5D",
      quantityKg: 1800,
      magazineId: m1.id,
      supplier: "Enaex Argentina",
      manufactureDate: day(-15),
      expiresAt: day(380),
      unNumber: "UN0082",
    },
  ]).returning();

  await db.insert(movementsTable).values([
    {
      type: "entry",
      materialId: mat1.id,
      quantityKg: 2400,
      magazineId: m1.id,
      performedBy: "Carolina Méndez",
      reason: "Recepción de proveedor Famesa",
      occurredAt: day(-30),
    },
    {
      type: "entry",
      materialId: mat2.id,
      quantityKg: 7000,
      magazineId: m1.id,
      performedBy: "Carolina Méndez",
      reason: "Compra mensual",
      occurredAt: day(-25),
    },
    {
      type: "exit",
      materialId: mat2.id,
      quantityKg: 500,
      magazineId: m1.id,
      performedBy: "Sergio Quiroga",
      reason: "Voladura cantera norte",
      occurredAt: day(-7),
    },
    {
      type: "entry",
      materialId: mat3.id,
      quantityKg: 4200,
      magazineId: m2.id,
      performedBy: "Jorge Salgado",
      reason: "Reposición trimestral",
      occurredAt: day(-90),
    },
    {
      type: "transfer",
      materialId: mat5.id,
      quantityKg: 200,
      magazineId: m3.id,
      destinationMagazineId: m1.id,
      performedBy: "Marcela Riquelme",
      reason: "Refuerzo operación norte",
      occurredAt: day(-2),
    },
    {
      type: "exit",
      materialId: mat1.id,
      quantityKg: 150,
      magazineId: m1.id,
      performedBy: "Sergio Quiroga",
      reason: "Voladura sector E-12",
      occurredAt: day(-1),
    },
  ]);

  await db.insert(transportsTable).values([
    {
      remitoNumber: "R-202604-00211",
      originMagazineId: m1.id,
      destination: "Frente de obra E-12, Sierra Grande",
      materialId: mat2.id,
      quantityKg: 800,
      vehiclePlate: "AE 422 KM",
      driverName: "Ramón Páez",
      driverLicense: "B2 - 28991002",
      escortInfo: "Escolta policial: Móvil 14 - Of. Sosa",
      status: "in_transit",
      scheduledAt: day(0),
      departedAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
    },
    {
      remitoNumber: "R-202604-00208",
      originMagazineId: m2.id,
      destination: "Mina Cerro Vanguardia, sector sur",
      materialId: mat4.id,
      quantityKg: 12,
      vehiclePlate: "OK 188 PT",
      driverName: "Diego Cárcamo",
      driverLicense: "B1 - 30441221",
      escortInfo: "Custodia armada Grupo Halcón",
      status: "scheduled",
      scheduledAt: day(2),
    },
    {
      remitoNumber: "R-202603-00177",
      originMagazineId: m3.id,
      destination: "Pozo LC-118, Loma Campana",
      materialId: mat5.id,
      quantityKg: 320,
      vehiclePlate: "AC 901 LX",
      driverName: "Hernán Bravo",
      driverLicense: "B2 - 27780914",
      status: "delivered",
      scheduledAt: day(-5),
      departedAt: day(-5),
      deliveredAt: day(-5),
    },
  ]);

  console.log("Seed completado.");
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
