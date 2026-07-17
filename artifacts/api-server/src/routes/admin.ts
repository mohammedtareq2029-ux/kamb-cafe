import { Router, Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { kambOrders, kambSettings } from "@workspace/db/schema";
import { desc, gt, eq } from "drizzle-orm";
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

export default router;
