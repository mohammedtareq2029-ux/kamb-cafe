import { Router } from "express";
import { db, orders } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";

const router = Router();

const PHONE_PATTERN = /^[+]?[0-9٠-٩][0-9٠-٩\s().-]{7,19}$/;

function isValidOrderItem(item: unknown): item is {
  name: string;
  nameEn?: string;
  price: number;
  qty: number;
} {
  if (!item || typeof item !== "object") return false;
  const value = item as Record<string, unknown>;
  return (
    typeof value.name === "string" &&
    value.name.trim().length > 0 &&
    (value.nameEn === undefined || typeof value.nameEn === "string") &&
    typeof value.price === "number" &&
    Number.isFinite(value.price) &&
    value.price > 0 &&
    Number.isInteger(value.price) &&
    typeof value.qty === "number" &&
    Number.isInteger(value.qty) &&
    value.qty > 0
  );
}

// POST /api/orders
router.post("/orders", async (req, res) => {
  try {
    const { customerName, phone, address, items, total, orderType, tableNumber } = req.body as {
      customerName?: string;
      phone?: string;
      address?: string;
      items?: unknown;
      total?: number;
      orderType?: string;
      tableNumber?: string;
    };
    if (!customerName?.trim() || !phone?.trim()) {
      res.status(400).json({ error: "الاسم ورقم الهاتف مطلوبان" });
      return;
    }
    if (!PHONE_PATTERN.test(phone.trim())) {
      res.status(400).json({ error: "رقم الهاتف غير صالح" });
      return;
    }
    if (
      !Array.isArray(items) ||
      items.length === 0 ||
      !items.every(isValidOrderItem) ||
      typeof total !== "number" ||
      !Number.isFinite(total) ||
      !Number.isInteger(total) ||
      total <= 0
    ) {
      res.status(400).json({ error: "تفاصيل الطلب أو الإجمالي غير صالحة" });
      return;
    }
    const normalizedOrderType = orderType === "dine-in" || orderType === "takeaway"
      ? orderType
      : null;
    if (!normalizedOrderType) {
      res.status(400).json({ error: "يجب اختيار نوع الطلب" });
      return;
    }
    const normalizedTableNumber = typeof tableNumber === "string" ? tableNumber.trim() : "";
    if (normalizedOrderType === "dine-in" && !normalizedTableNumber) {
      res.status(400).json({ error: "رقم الطاولة مطلوب للطلب داخل الكافيه" });
      return;
    }
    const normalizedAddress = normalizedOrderType === "dine-in"
      ? `داخل الكافيه${address?.trim() ? ` — ${address.trim()}` : ""}`
      : address?.trim() || "استلام من الكافيه";
    const [newOrder] = await db
      .insert(orders)
      .values({
        customerName: customerName.trim(),
        phone: phone.trim(),
        address: normalizedAddress,
        items,
        total,
        orderType: normalizedOrderType,
        tableNumber: normalizedTableNumber,
        status: "pending",
      })
      .returning();
    res.status(201).json({ order: newOrder });
  } catch (err) {
    (req as any).log?.error?.(err, "create order error");
    res.status(500).json({ error: "فشل في تسجيل الطلب" });
  }
});

// GET /api/orders — authenticated customer's order history
router.get("/orders", requireAuth, async (req, res) => {
  try {
    const userId = Number(req.user?.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      res.status(401).json({ error: "غير مصرح — يرجى تسجيل الدخول أولاً" });
      return;
    }
    const customerOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(orders.createdAt);
    res.json({ orders: customerOrders });
  } catch (err) {
    (req as any).log?.error?.(err, "fetch order history error");
    res.status(500).json({ error: "فشل في جلب طلباتك" });
  }
});

// GET /api/orders/:id/status
router.get("/orders/:id/status", async (req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    const orderId = parseInt(req.params.id, 10);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      res.status(400).json({ error: "رقم الطلب غير صالح" });
      return;
    }
    const [order] = await db
      .select({ id: orders.id, status: orders.status })
      .from(orders)
      .where(eq(orders.id, orderId));
    if (!order) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ error: "فشل في جلب حالة الطلب" });
  }
});

// PATCH /api/orders/:id/status
router.patch("/orders/:id/status", async (req, res) => {
  try {
    const orderId = parseInt(req.params.id, 10);
    const { status } = req.body as { status?: string };
    if (!["pending", "accepted", "rejected"].includes(status ?? "")) {
      res.status(400).json({ error: "حالة الطلب غير صالحة" });
      return;
    }
    const [updatedOrder] = await db
      .update(orders)
      .set({ status: status! })
      .where(eq(orders.id, orderId))
      .returning();
    if (!updatedOrder) {
      res.status(404).json({ error: "الطلب غير موجود" });
      return;
    }
    res.json({ order: updatedOrder });
  } catch (err) {
    (req as any).log?.error?.(err, "update order status error");
    res.status(500).json({ error: "فشل في تحديث حالة الطلب" });
  }
});

export default router;