import { Router, Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db } from "@workspace/db";
import { kambOrders, kambSettings, kambProducts } from "@workspace/db/schema";
import { desc, gt, eq, asc } from "drizzle-orm";
import { getOrCreateSettings } from "./settings";

// ── Image upload storage ───────────────────────────────────────────────────────
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
      cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (/image\/(jpeg|jpg|png|webp)/.test(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG, PNG, and WEBP images are allowed"));
  },
});

const router = Router();

// ── JWT secret — required; startup validation in index.ts ensures it exists ────
function getSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set — cannot sign/verify tokens");
  return secret;
}

// ── In-memory rate limiter (5 attempts / 60 s per IP) ─────────────────────────
interface RateEntry { count: number; resetAt: number }
const loginAttempts = new Map<string, RateEntry>();

function checkRateLimit(ip: string): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  const entry = loginAttempts.get(ip);

  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return { allowed: true, retryAfter: 0 };
  }
  if (entry.count >= 5) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count++;
  return { allowed: true, retryAfter: 0 };
}

// Purge stale entries once every 5 minutes to avoid unbounded growth
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of loginAttempts) {
    if (now > entry.resetAt) loginAttempts.delete(ip);
  }
}, 300_000);

// ── POST /api/admin/login  (no auth required — registered BEFORE middleware) ───
router.post("/login", async (req, res) => {
  // Resolve client IP (works behind Replit proxy)
  const ip =
    (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() ??
    req.socket?.remoteAddress ??
    "unknown";

  const { allowed, retryAfter } = checkRateLimit(ip);

  if (!allowed) {
    res
      .status(429)
      .json({ error: `تجاوزت الحد المسموح. انتظر ${retryAfter} ثانية ثم حاول مجدداً.` });
    return;
  }

  const { password } = req.body as { password?: string };
  const adminPassword = process.env.KAMB_ADMIN_KEY;
  if (!adminPassword) {
    res.status(500).json({ error: "خطأ في إعداد الخادم — تواصل مع المسؤول" });
    return;
  }

  if (!password || password !== adminPassword) {
    res.status(401).json({ error: "كلمة المرور غير صحيحة، حاول مرة أخرى." });
    return;
  }

  // Success — clear rate limit so the admin isn't self-throttled
  loginAttempts.delete(ip);

  const token = jwt.sign({ role: "admin" }, getSecret(), { expiresIn: "8h" });
  res.json({ token });
});

// ── JWT admin middleware (applied AFTER login route) ───────────────────────────
function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const auth = req.headers.authorization;
  if (!auth?.startsWith("Bearer ")) {
    res.status(403).json({ error: "غير مصرح — يرجى تسجيل الدخول" });
    return;
  }
  try {
    const payload = jwt.verify(auth.slice(7), getSecret()) as { role: string };
    if (payload.role !== "admin") throw new Error("not admin");
    next();
  } catch {
    res.status(403).json({ error: "انتهت جلسة الدخول — يرجى تسجيل الدخول مجدداً" });
  }
}

// All routes below this line require a valid admin JWT
router.use(requireAdmin);

// ── POST /api/admin/upload ────────────────────────────────────────────────────
router.post("/upload", imageUpload.single("image"), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "لم يتم تحميل أي صورة" });
    return;
  }
  res.json({ url: `/api/uploads/${req.file.filename}` });
});

// ── GET /api/admin/orders ─────────────────────────────────────────────────────
router.get("/orders", async (req, res) => {
  try {
    const orders = await db
      .select()
      .from(kambOrders)
      .orderBy(desc(kambOrders.createdAt))
      .limit(100);
    res.json({ orders });
  } catch (err) {
    req.log?.error(err, "admin fetch orders error");
    res.status(500).json({ error: "خطأ في جلب الطلبات" });
  }
});

// ── GET /api/admin/orders/poll?since=<id> ────────────────────────────────────
router.get("/orders/poll", async (req, res) => {
  try {
    const since = isNaN(+(req.query.since as string)) ? 0 : +(req.query.since as string);
    const orders = await db
      .select()
      .from(kambOrders)
      .where(gt(kambOrders.id, since))
      .orderBy(desc(kambOrders.createdAt));
    res.json({ orders });
  } catch (err) {
    req.log?.error(err, "admin poll error");
    res.status(500).json({ error: "خطأ في الاستعلام" });
  }
});

// ── PATCH /api/admin/orders/:id ───────────────────────────────────────────────
router.patch("/orders/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { status } = req.body as { status?: string };
    if (!["accepted", "rejected", "pending"].includes(status ?? "")) {
      res.status(400).json({ error: "حالة غير صالحة" });
      return;
    }
    const [updated] = await db
      .update(kambOrders)
      .set({ status: status! })
      .where(eq(kambOrders.id, id))
      .returning();
    if (!updated) { res.status(404).json({ error: "الطلب غير موجود" }); return; }
    res.json({ order: updated });
  } catch (err) {
    req.log?.error(err, "admin update order error");
    res.status(500).json({ error: "خطأ في تحديث الطلب" });
  }
});

// ── GET /api/admin/settings ───────────────────────────────────────────────────
router.get("/settings", async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ settings });
  } catch (err) {
    req.log?.error(err, "admin get settings error");
    res.status(500).json({ error: "خطأ في جلب الإعدادات" });
  }
});

// ── PUT /api/admin/settings ───────────────────────────────────────────────────
router.put("/settings", async (req, res) => {
  try {
    const {
      phone, phone2, address, locationUrl, instagramUrl, facebookUrl,
      openTime, closeTime,
      busyMode, happyHourActive, happyHourDiscount, happyHourEndsAt,
    } = req.body as {
      phone?: string; phone2?: string; address?: string; locationUrl?: string;
      instagramUrl?: string; facebookUrl?: string;
      openTime?: string; closeTime?: string;
      busyMode?: boolean; happyHourActive?: boolean;
      happyHourDiscount?: number; happyHourEndsAt?: string | null;
    };

    const existing = await getOrCreateSettings();
    const updates: Record<string, unknown> = { updatedAt: new Date() };
    if (phone        !== undefined) updates.phone        = phone;
    if (phone2       !== undefined) updates.phone2       = phone2;
    if (address      !== undefined) updates.address      = address;
    if (locationUrl  !== undefined) updates.locationUrl  = locationUrl;
    if (instagramUrl !== undefined) updates.instagramUrl = instagramUrl;
    if (facebookUrl  !== undefined) updates.facebookUrl  = facebookUrl;
    if (openTime     !== undefined) updates.openTime     = openTime;
    if (closeTime    !== undefined) updates.closeTime    = closeTime;
    if (busyMode         !== undefined) updates.busyMode         = busyMode;
    if (happyHourActive  !== undefined) updates.happyHourActive  = happyHourActive;
    if (happyHourDiscount !== undefined) updates.happyHourDiscount = happyHourDiscount;
    if (happyHourEndsAt !== undefined)
      updates.happyHourEndsAt = happyHourEndsAt ? new Date(happyHourEndsAt) : null;

    const [updated] = await db
      .update(kambSettings)
      .set(updates)
      .where(eq(kambSettings.id, existing.id))
      .returning();

    res.json({ settings: updated });
  } catch (err) {
    req.log?.error(err, "admin update settings error");
    res.status(500).json({ error: "خطأ في حفظ الإعدادات" });
  }
});

// ════════════════════════════════════════════════════════════════════════════
// PRODUCT MANAGEMENT
// ════════════════════════════════════════════════════════════════════════════

router.get("/products", async (req, res) => {
  try {
    const products = await db
      .select()
      .from(kambProducts)
      .orderBy(asc(kambProducts.category), asc(kambProducts.sortOrder), asc(kambProducts.id));
    res.json({ products });
  } catch (err) {
    req.log?.error(err, "admin fetch products error");
    res.status(500).json({ error: "خطأ في جلب المنتجات" });
  }
});

router.post("/products", async (req, res) => {
  try {
    const {
      nameAr, nameEn = "", descriptionAr = "", descriptionEn = "",
      price, category, imageUrl = "", inStock = true, sortOrder = 0,
    } = req.body as {
      nameAr: string; nameEn?: string; descriptionAr?: string; descriptionEn?: string;
      price: number; category: string; imageUrl?: string; inStock?: boolean; sortOrder?: number;
    };

    if (!nameAr?.trim()) { res.status(400).json({ error: "الاسم العربي مطلوب" }); return; }
    if (!price || price <= 0) { res.status(400).json({ error: "السعر يجب أن يكون أكبر من صفر" }); return; }
    if (!category?.trim()) { res.status(400).json({ error: "الفئة مطلوبة" }); return; }

    const [product] = await db.insert(kambProducts).values({
      nameAr: nameAr.trim(), nameEn: nameEn.trim(),
      descriptionAr: descriptionAr.trim(), descriptionEn: descriptionEn.trim(),
      price, category: category.trim(), imageUrl: imageUrl.trim(), inStock, sortOrder,
    }).returning();

    res.status(201).json({ product });
  } catch (err) {
    req.log?.error(err, "admin create product error");
    res.status(500).json({ error: "خطأ في إضافة المنتج" });
  }
});

router.put("/products/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const {
      nameAr, nameEn, descriptionAr, descriptionEn,
      price, category, imageUrl, inStock, sortOrder,
    } = req.body as Partial<{
      nameAr: string; nameEn: string; descriptionAr: string; descriptionEn: string;
      price: number; category: string; imageUrl: string; inStock: boolean; sortOrder: number;
    }>;

    if (nameAr !== undefined && !nameAr.trim()) {
      res.status(400).json({ error: "الاسم العربي لا يمكن أن يكون فارغاً" }); return;
    }
    if (price !== undefined && price <= 0) {
      res.status(400).json({ error: "السعر يجب أن يكون أكبر من صفر" }); return;
    }

    const updates: Record<string, unknown> = {};
    if (nameAr        !== undefined) updates.nameAr        = nameAr.trim();
    if (nameEn        !== undefined) updates.nameEn        = nameEn.trim();
    if (descriptionAr !== undefined) updates.descriptionAr = descriptionAr.trim();
    if (descriptionEn !== undefined) updates.descriptionEn = descriptionEn.trim();
    if (price         !== undefined) updates.price         = price;
    if (category      !== undefined) updates.category      = category.trim();
    if (imageUrl      !== undefined) updates.imageUrl      = imageUrl.trim();
    if (inStock       !== undefined) updates.inStock       = inStock;
    if (sortOrder     !== undefined) updates.sortOrder     = sortOrder;

    const [updated] = await db
      .update(kambProducts).set(updates).where(eq(kambProducts.id, id)).returning();
    if (!updated) { res.status(404).json({ error: "المنتج غير موجود" }); return; }
    res.json({ product: updated });
  } catch (err) {
    req.log?.error(err, "admin update product error");
    res.status(500).json({ error: "خطأ في تحديث المنتج" });
  }
});

router.patch("/products/:id/stock", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { inStock } = req.body as { inStock: boolean };
    if (typeof inStock !== "boolean") {
      res.status(400).json({ error: "قيمة المخزون يجب أن تكون true أو false" }); return;
    }
    const [updated] = await db
      .update(kambProducts).set({ inStock }).where(eq(kambProducts.id, id)).returning();
    if (!updated) { res.status(404).json({ error: "المنتج غير موجود" }); return; }
    res.json({ product: updated });
  } catch (err) {
    req.log?.error(err, "admin toggle stock error");
    res.status(500).json({ error: "خطأ في تحديث المخزون" });
  }
});

router.delete("/products/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [deleted] = await db
      .delete(kambProducts).where(eq(kambProducts.id, id)).returning();
    if (!deleted) { res.status(404).json({ error: "المنتج غير موجود" }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log?.error(err, "admin delete product error");
    res.status(500).json({ error: "خطأ في حذف المنتج" });
  }
});

export default router;
