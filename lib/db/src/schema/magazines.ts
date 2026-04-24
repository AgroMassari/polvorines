import { pgTable, text, doublePrecision, timestamp, uuid } from "drizzle-orm/pg-core";

export const magazinesTable = pgTable("magazines", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  location: text("location").notNull(),
  capacityKg: doublePrecision("capacity_kg").notNull(),
  status: text("status").notNull().default("active"),
  licenseNumber: text("license_number"),
  licenseExpiresAt: timestamp("license_expires_at", { withTimezone: true }).notNull(),
  manager: text("manager"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Magazine = typeof magazinesTable.$inferSelect;
