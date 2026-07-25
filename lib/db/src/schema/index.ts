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
  orderType:    text("order_type").notNull().default("takeaway"),   // 'dine-in' | 'takeaway' | 'delivery'
  tableNumber:  text("table_number"),
  paymentMethod: text("payment_method").notNull().default("cash"),
  paymentReceiptUrl: text("payment_receipt_url"),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  createdAt:    timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Settings (single-row, id = 1) ───────────────────────────────────────────
export const kambSettings = pgTable("kamb_settings", {
  id:                   serial("id").primaryKey(),
  phone:                text("phone").notNull().default(""),
  phone2:               text("phone2").notNull().default(""),
  address:              text("address").notNull().default("مصر الجديدة، النزهة"),
  locationUrl:          text("location_url").notNull().default(""),
  instagramUrl:         text("instagram_url").notNull().default(""),
  facebookUrl:          text("facebook_url").notNull().default(""),
  openTime:             text("open_time").notNull().default("10:00"),
  closeTime:            text("close_time").notNull().default("00:00"),
  instapayNumber:       text("instapay_number").notNull().default(""),
  instapayAddress:      text("instapay_address").notNull().default(""),
  deliveryFee:          integer("delivery_fee").notNull().default(0),
  freeDeliveryThreshold: integer("free_delivery_threshold"),
  busyMode:             boolean("busy_mode").notNull().default(false),
  happyHourActive:      boolean("happy_hour_active").notNull().default(false),
  happyHourDiscount:    integer("happy_hour_discount").notNull().default(0),
  happyHourEndsAt:      timestamp("happy_hour_ends_at", { withTimezone: true }),
  updatedAt:            timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Products ─────────────────────────────────────────────────────────────────
export const kambProducts = pgTable("kamb_products", {
  id:            serial("id").primaryKey(),
  nameAr:        text("name_ar").notNull(),
  nameEn:        text("name_en").notNull().default(""),
  descriptionAr: text("description_ar").notNull().default(""),
  descriptionEn: text("description_en").notNull().default(""),
  price:         integer("price").notNull(),
  category:      text("category").notNull(),
  imageUrl:      text("image_url").notNull().default(""),
  inStock:       boolean("in_stock").notNull().default(true),
  sortOrder:     integer("sort_order").notNull().default(0),
  createdAt:     timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Suggestions / Wishlist ───────────────────────────────────────────────────
export const kambSuggestions = pgTable("kamb_suggestions", {
  id:         serial("id").primaryKey(),
  suggestion: text("suggestion").notNull(),
  count:      integer("count").notNull().default(1),
  createdAt:  timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// ─── Order Feedback (5-star ratings) ─────────────────────────────────────────
export const kambFeedback = pgTable("kamb_feedback", {
  id:        serial("id").primaryKey(),
  orderId:   integer("order_id").references(() => kambOrders.id),
  rating:    integer("rating").notNull(),
  comment:   text("comment").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Canonical application names. The physical KAMB-prefixed table names are kept
// to preserve the existing database and make it impossible for route files to
// accidentally import a second, incompatible schema.
export const users = kambUsers;
export const orders = kambOrders;
export const shopSettings = kambSettings;
export const products = kambProducts;
export const suggestions = kambSuggestions;
export const feedback = kambFeedback;

export type KambUser = typeof kambUsers.$inferSelect;
export type KambOrder = typeof kambOrders.$inferSelect;
export type KambSettings = typeof kambSettings.$inferSelect;
export type KambProduct = typeof kambProducts.$inferSelect;
export type KambSuggestion = typeof kambSuggestions.$inferSelect;
export type KambFeedback = typeof kambFeedback.$inferSelect;

export type User = KambUser;
export type Order = KambOrder;
export type ShopSettings = KambSettings;
export type Product = KambProduct;
