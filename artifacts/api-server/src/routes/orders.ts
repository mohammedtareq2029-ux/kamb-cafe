import { Router } from "express";
import { db } from "@workspace/db";
import { kambOrders } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

const router = Router();

// ── POST /api/orders ──────────────────────────────────────────────────────────
// Public — no auth required (guest checkout)
router.post("/", async (req, res) => {
  try {
    const { customerName, items, total, address, phone } = req.body as {
      customerName?: string;
      items?: { name: string; price: number; qty: number }[];
      total?: number;
      address?: string;
      phone?: string;
    };

    if (!items?.length || !total || !address?.trim() || !phone?.trim() || !customerName?.trim()) {
      res.status(400).json({ error: "بيانات الطلب ناقصة" });
      return;
    }

    // Optionally attach userId if request carries a valid Bearer token
    let userId: number | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      try {
        const { verifyToken } = await import("../middleware/auth");
        const payload = verifyToken(authHeader.slice(7));
        userId = payload.userId;
      } catch {
        // Guest order — no userId
      }
    }

    const [order] = await db
      .insert(kambOrders)
      .values({
        userId:       userId ?? undefined,
        customerName: customerName.trim(),
        items:        items as any,
        total,
        address:      address.trim(),
        phone:        phone.trim(),
        status:       "pending",
      })
      .returning();

    res.status(201).json({ order });
  } catch (err) {
    req.log?.error(err, "save order error");
    res.status(500).json({ error: "حدث خطأ أثناء حفظ الطلب" });
  }
});

// ── GET /api/orders/:id/status ───────────────────────────────────────────────
// Public — only exposes the status field so the customer can track their order
// without requiring auth. No personal data is leaked.
router.get("/:id/status", async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id) || id <= 0) {
      res.status(400).json({ error: "رقم الطلب غير صحيح" });
      return;
    }
    const rows = await db
      .select({ id: kambOrders.id, status: kambOrders.status })
      .from(kambOrders)
      .where(eq(kambOrders.id, id))
      .limit(1);
    if (!rows.length) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }
    res.json(rows[0]);
  } catch (err) {
    req.log?.error(err, "order status error");
    res.status(500).json({ error: "حدث خطأ أثناء جلب حالة الطلب" });
  }
});

// ── GET /api/orders ───────────────────────────────────────────────────────────
// Auth-required — returns orders for the logged-in user
router.get("/", requireAuth, async (req, res) => {
  try {
    const orders = await db
      .select()
      .from(kambOrders)
      .where(eq(kambOrders.userId, req.user!.userId))
      .orderBy(desc(kambOrders.createdAt));

    res.json({ orders });
  } catch (err) {
    req.log?.error(err, "fetch orders error");
    res.status(500).json({ error: "حدث خطأ أثناء جلب الطلبات" });
  }
});

export default router;
