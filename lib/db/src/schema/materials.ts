import { pgTable, text, doublePrecision, integer, timestamp, uuid } from "drizzle-orm/pg-core";
import { magazinesTable } from "./magazines";

export const materialsTable = pgTable("materials", {
  id: uuid("id").primaryKey().defaultRandom(),
  lotNumber: text("lot_number").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  hazardClass: text("hazard_class").notNull(),
  quantityKg: doublePrecision("quantity_kg").notNull(),
  unitCount: integer("unit_count"),
  magazineId: uuid("magazine_id").notNull().references(() => magazinesTable.id, { onDelete: "restrict" }),
  supplier: text("supplier").notNull(),
  manufactureDate: timestamp("manufacture_date", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  unNumber: text("un_number"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Material = typeof materialsTable.$inferSelect;
