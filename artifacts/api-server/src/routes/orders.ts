import { Router } from "express";
import { db } from "@workspace/db";
import { kambOrders } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

const router = Router();

// All order routes require authentication
router.use(requireAuth);

// ── POST /api/orders ─────────────────────────────────────────────────────────
router.post("/", async (req, res) => {
  try {
    const { items, total, address, phone } = req.body as {
      items?: { name: string; price: number; qty: number }[];
      total?: number;
      address?: string;
      phone?: string;
    };

    if (!items?.length || !total || !address?.trim() || !phone?.trim()) {
      res.status(400).json({ error: "بيانات الطلب ناقصة" });
      return;
    }

    const [order] = await db
      .insert(kambOrders)
      .values({
        userId:  req.user!.userId,
        items:   items as any,
        total,
        address: address.trim(),
        phone:   phone.trim(),
      })
      .returning();

    res.status(201).json({ order });
  } catch (err) {
    console.error("save order error:", err);
    res.status(500).json({ error: "حدث خطأ أثناء حفظ الطلب" });
  }
});

// ── GET /api/orders ──────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const orders = await db
      .select()
      .from(kambOrders)
      .where(eq(kambOrders.userId, req.user!.userId))
      .orderBy(desc(kambOrders.createdAt));

    res.json({ orders });
  } catch (err) {
    console.error("fetch orders error:", err);
    res.status(500).json({ error: "حدث خطأ أثناء جلب الطلبات" });
  }
});

export default router;
