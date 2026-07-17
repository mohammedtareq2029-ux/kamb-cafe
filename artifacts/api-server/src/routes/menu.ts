import { Router } from "express";
import { db } from "@workspace/db";
import { kambProducts } from "@workspace/db/schema";
import { asc } from "drizzle-orm";

const router = Router();

// ── Default seed data (mirrors the original hardcoded menu) ───────────────────
const SEED_PRODUCTS = [
  // Hot Drinks
  { nameAr: "إسبريسو",           nameEn: "Espresso",              price: 35, category: "مشروبات ساخنة",        sortOrder: 0 },
  { nameAr: "لاتيه",             nameEn: "Latte",                 price: 50, category: "مشروبات ساخنة",        sortOrder: 1 },
  { nameAr: "كابتشينو",          nameEn: "Cappuccino",            price: 50, category: "مشروبات ساخنة",        sortOrder: 2 },
  { nameAr: "أمريكانو",          nameEn: "Americano",             price: 40, category: "مشروبات ساخنة",        sortOrder: 3 },
  // Cold & Matcha
  { nameAr: "آيس لاتيه",        nameEn: "Iced Latte",            price: 55, category: "مشروبات باردة وماتشا", sortOrder: 0 },
  { nameAr: "سبانش لاتيه بارد", nameEn: "Spanish Iced Latte",    price: 60, category: "مشروبات باردة وماتشا", sortOrder: 1 },
  { nameAr: "آيس ماتشا لاتيه", nameEn: "Iced Matcha Latte",     price: 65, category: "مشروبات باردة وماتشا", sortOrder: 2 },
  { nameAr: "موهيتو منعش",      nameEn: "Refreshing Mojito",     price: 45, category: "مشروبات باردة وماتشا", sortOrder: 3 },
  // Sandwiches & Snacks
  { nameAr: "سندوتش تيركي مدخن", nameEn: "Smoked Turkey Sandwich", price: 70, category: "سندوتشات وخفايف",  sortOrder: 0 },
  { nameAr: "كرواسون جبنة",      nameEn: "Cheese Croissant",       price: 40, category: "سندوتشات وخفايف",  sortOrder: 1 },
  { nameAr: "سندوتش كلوب",       nameEn: "Club Sandwich",          price: 80, category: "سندوتشات وخفايف",  sortOrder: 2 },
  // Desserts
  { nameAr: "مولتن كيك", nameEn: "Molten Cake",  price: 60, category: "الحلويات", sortOrder: 0 },
  { nameAr: "تشيز كيك",  nameEn: "Cheesecake",   price: 65, category: "الحلويات", sortOrder: 1 },
  { nameAr: "براونيز",   nameEn: "Brownies",      price: 45, category: "الحلويات", sortOrder: 2 },
];

// ── GET /api/menu — public ────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    // Auto-seed once if table is empty
    const existing = await db.select().from(kambProducts).limit(1);
    if (existing.length === 0) {
      await db.insert(kambProducts).values(SEED_PRODUCTS);
    }

    const products = await db
      .select()
      .from(kambProducts)
      .orderBy(asc(kambProducts.category), asc(kambProducts.sortOrder), asc(kambProducts.id));

    res.json({ products });
  } catch (err) {
    req.log?.error(err, "fetch menu error");
    res.status(500).json({ error: "خطأ في جلب المنيو" });
  }
});

export default router;
