import { Router, Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { kambOrders, kambSettings, kambProducts } from "@workspace/db/schema";
import { desc, gt, eq, asc } from "drizzle-orm";
import { getOrCreateSettings } from "./settings";

const router = Router();

const ADMIN_KEY = process.env.KAMB_ADMIN_KEY ?? "Kamb2026";

// ── Admin auth middleware ──────────────────────────────────────────────────────
function requireAdminKey(req: Request, res: Response, next: NextFunction): void {
  const key = req.headers["x-admin-key"] as string | undefined;
  if (key !== ADMIN_KEY) {
    res.status(403).json({ error: "غير مصرح" });
    return;
  }
  next();
}

router.use(requireAdminKey);

// ── GET /api/admin/orders ─────────────────────────────────────────────────────
// Returns all orders newest-first (for the full orders list view)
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
// Returns only orders with id > since (new orders since last check)
router.get("/orders/poll", async (req, res) => {
  try {
    const sinceRaw = parseInt(req.query.since as string, 10);
    const since = isNaN(sinceRaw) ? 0 : sinceRaw;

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
// Update order status: accepted | rejected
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

    if (!updated) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }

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
    const { phone, address, locationUrl, instagramUrl, facebookUrl } = req.body as {
      phone?:        string;
      address?:      string;
      locationUrl?:  string;
      instagramUrl?: string;
      facebookUrl?:  string;
    };

    // Ensure the row exists first
    const existing = await getOrCreateSettings();

    const [updated] = await db
      .update(kambSettings)
      .set({
        phone:        phone        ?? existing.phone,
        address:      address      ?? existing.address,
        locationUrl:  locationUrl  ?? existing.locationUrl,
        instagramUrl: instagramUrl ?? existing.instagramUrl,
        facebookUrl:  facebookUrl  ?? existing.facebookUrl,
        updatedAt:    new Date(),
      })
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

// ── GET /api/admin/products ───────────────────────────────────────────────────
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

// ── POST /api/admin/products ──────────────────────────────────────────────────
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

// ── PUT /api/admin/products/:id ───────────────────────────────────────────────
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
      .update(kambProducts)
      .set(updates)
      .where(eq(kambProducts.id, id))
      .returning();

    if (!updated) { res.status(404).json({ error: "المنتج غير موجود" }); return; }
    res.json({ product: updated });
  } catch (err) {
    req.log?.error(err, "admin update product error");
    res.status(500).json({ error: "خطأ في تحديث المنتج" });
  }
});

// ── PATCH /api/admin/products/:id/stock ──────────────────────────────────────
router.patch("/products/:id/stock", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { inStock } = req.body as { inStock: boolean };
    if (typeof inStock !== "boolean") {
      res.status(400).json({ error: "قيمة المخزون يجب أن تكون true أو false" }); return;
    }
    const [updated] = await db
      .update(kambProducts)
      .set({ inStock })
      .where(eq(kambProducts.id, id))
      .returning();
    if (!updated) { res.status(404).json({ error: "المنتج غير موجود" }); return; }
    res.json({ product: updated });
  } catch (err) {
    req.log?.error(err, "admin toggle stock error");
    res.status(500).json({ error: "خطأ في تحديث المخزون" });
  }
});

// ── DELETE /api/admin/products/:id ───────────────────────────────────────────
router.delete("/products/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const [deleted] = await db
      .delete(kambProducts)
      .where(eq(kambProducts.id, id))
      .returning();
    if (!deleted) { res.status(404).json({ error: "المنتج غير موجود" }); return; }
    res.json({ success: true });
  } catch (err) {
    req.log?.error(err, "admin delete product error");
    res.status(500).json({ error: "خطأ في حذف المنتج" });
  }
});

export default router;
