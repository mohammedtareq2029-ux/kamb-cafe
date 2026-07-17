import { pgTable, serial, text, integer, jsonb, timestamp, boolean } from "drizzle-orm/pg-core";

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
  userId:       integer("user_id").references(() => kambUsers.id),
  customerName: text("customer_name").notNull().default(""),
  items:        jsonb("items").notNull(),
  total:        integer("total").notNull(),
  address:      text("address").notNull(),
  phone:        text("phone").notNull(),
  status:       text("status").notNull().default("pending"),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Settings (single-row, id = 1) ───────────────────────────────────────────
export const kambSettings = pgTable("kamb_settings", {
  id:           serial("id").primaryKey(),
  phone:        text("phone").notNull().default(""),
  address:      text("address").notNull().default("مصر الجديدة، النزهة"),
  locationUrl:  text("location_url").notNull().default(""),
  instagramUrl: text("instagram_url").notNull().default(""),
  facebookUrl:  text("facebook_url").notNull().default(""),
  updatedAt:    timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Products ─────────────────────────────────────────────────────────────────
export const kambProducts = pgTable("kamb_products", {
  id:            serial("id").primaryKey(),
  nameAr:        text("name_ar").notNull(),
  nameEn:        text("name_en").notNull().default(""),
  descriptionAr: text("description_ar").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  price:         integer("price").notNull(),
  category:      text("category").notNull(),  // Arabic category key
  imageUrl:      text("image_url").notNull().default(""),
  inStock:       boolean("in_stock").notNull().default(true),
  sortOrder:     integer("sort_order").notNull().default(0),
  createdAt:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type KambUser     = typeof kambUsers.$inferSelect;
export type KambOrder    = typeof kambOrders.$inferSelect;
export type KambSettings = typeof kambSettings.$inferSelect;
export type KambProduct  = typeof kambProducts.$inferSelect;
