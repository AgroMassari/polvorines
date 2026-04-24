import type { Magazine, Material, Movement, Transport } from "@workspace/db";

type MagazineWithUsage = Magazine & { usedKg: number };

export function serializeMagazine(m: MagazineWithUsage) {
  return {
    id: m.id,
    name: m.name,
    code: m.code,
    location: m.location,
    capacityKg: m.capacityKg,
    usedKg: m.usedKg,
    status: m.status,
    licenseNumber: m.licenseNumber,
    licenseExpiresAt: m.licenseExpiresAt.toISOString(),
    manager: m.manager,
    notes: m.notes,
    createdAt: m.createdAt.toISOString(),
  };
}

export function serializeMaterial(
  mat: Material,
  magazineName: string,
) {
  return {
    id: mat.id,
    lotNumber: mat.lotNumber,
    name: mat.name,
    type: mat.type,
    hazardClass: mat.hazardClass,
    quantityKg: mat.quantityKg,
    unitCount: mat.unitCount,
    magazineId: mat.magazineId,
    magazineName,
    supplier: mat.supplier,
    manufactureDate: mat.manufactureDate.toISOString(),
    expiresAt: mat.expiresAt.toISOString(),
    unNumber: mat.unNumber,
    notes: mat.notes,
    createdAt: mat.createdAt.toISOString(),
  };
}

export function serializeMovement(
  mv: Movement,
  materialName: string,
  magazineName: string,
  destinationMagazineName: string | null,
) {
  return {
    id: mv.id,
    type: mv.type,
    materialId: mv.materialId,
    materialName,
    quantityKg: mv.quantityKg,
    magazineId: mv.magazineId,
    magazineName,
    destinationMagazineId: mv.destinationMagazineId,
    destinationMagazineName,
    performedBy: mv.performedBy,
    performedByUserId: mv.performedByUserId,
    reason: mv.reason,
    occurredAt: mv.occurredAt.toISOString(),
    createdAt: mv.createdAt.toISOString(),
  };
}

export function serializeTransport(
  t: Transport,
  originMagazineName: string,
  materialName: string,
) {
  return {
    id: t.id,
    remitoNumber: t.remitoNumber,
    originMagazineId: t.originMagazineId,
    originMagazineName,
    destination: t.destination,
    materialId: t.materialId,
    materialName,
    quantityKg: t.quantityKg,
    vehiclePlate: t.vehiclePlate,
    driverName: t.driverName,
    driverLicense: t.driverLicense,
    escortInfo: t.escortInfo,
    status: t.status,
    scheduledAt: t.scheduledAt.toISOString(),
    departedAt: t.departedAt ? t.departedAt.toISOString() : null,
    deliveredAt: t.deliveredAt ? t.deliveredAt.toISOString() : null,
    currentLatitude: t.currentLatitude,
    currentLongitude: t.currentLongitude,
    locationUpdatedAt: t.locationUpdatedAt ? t.locationUpdatedAt.toISOString() : null,
    createdByUserId: t.createdByUserId,
    notes: t.notes,
    createdAt: t.createdAt.toISOString(),
  };
}
