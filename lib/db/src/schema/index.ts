import { pgTable, serial, text, integer, jsonb, timestamp } from "drizzle-orm/pg-core";

// ─── Users ───────────────────────────────────────────────────────────────────
export const kambUsers = pgTable("kamb_users", {
  id:           serial("id").primaryKey(),
  email:        text("email").notNull().unique(),
  name:         text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Orders ──────────────────────────────────────────────────────────────────
export const kambOrders = pgTable("kamb_orders", {
  id:           serial("id").primaryKey(),
  userId:       integer("user_id").references(() => kambUsers.id), // nullable — guests allowed
  customerName: text("customer_name").notNull().default(""),
  items:        jsonb("items").notNull(),   // { name, price, qty }[]
  total:        integer("total").notNull(), // in EGP
  address:      text("address").notNull(),
  phone:        text("phone").notNull(),
  status:       text("status").notNull().default("pending"), // pending | accepted | rejected
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type KambUser  = typeof kambUsers.$inferSelect;
export type KambOrder = typeof kambOrders.$inferSelect;
