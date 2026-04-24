import { pgTable, text, doublePrecision, timestamp, uuid } from "drizzle-orm/pg-core";
import { magazinesTable } from "./magazines";
import { materialsTable } from "./materials";

export const movementsTable = pgTable("movements", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type").notNull(),
  materialId: uuid("material_id").notNull().references(() => materialsTable.id, { onDelete: "cascade" }),
  quantityKg: doublePrecision("quantity_kg").notNull(),
  magazineId: uuid("magazine_id").notNull().references(() => magazinesTable.id, { onDelete: "restrict" }),
  destinationMagazineId: uuid("destination_magazine_id").references(() => magazinesTable.id, { onDelete: "restrict" }),
  performedBy: text("performed_by").notNull(),
  performedByUserId: text("performed_by_user_id"),
  reason: text("reason"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Movement = typeof movementsTable.$inferSelect;
