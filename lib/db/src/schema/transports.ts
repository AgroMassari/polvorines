import { pgTable, text, doublePrecision, timestamp, uuid } from "drizzle-orm/pg-core";
import { magazinesTable } from "./magazines";
import { materialsTable } from "./materials";

export const transportsTable = pgTable("transports", {
  id: uuid("id").primaryKey().defaultRandom(),
  remitoNumber: text("remito_number").notNull().unique(),
  originMagazineId: uuid("origin_magazine_id").notNull().references(() => magazinesTable.id, { onDelete: "restrict" }),
  destination: text("destination").notNull(),
  materialId: uuid("material_id").notNull().references(() => materialsTable.id, { onDelete: "restrict" }),
  quantityKg: doublePrecision("quantity_kg").notNull(),
  vehiclePlate: text("vehicle_plate").notNull(),
  driverName: text("driver_name").notNull(),
  driverLicense: text("driver_license"),
  escortInfo: text("escort_info"),
  status: text("status").notNull().default("scheduled"),
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }).notNull(),
  departedAt: timestamp("departed_at", { withTimezone: true }),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  notes: text("notes"),
  currentLatitude: doublePrecision("current_latitude"),
  currentLongitude: doublePrecision("current_longitude"),
  locationUpdatedAt: timestamp("location_updated_at", { withTimezone: true }),
  createdByUserId: text("created_by_user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Transport = typeof transportsTable.$inferSelect;
