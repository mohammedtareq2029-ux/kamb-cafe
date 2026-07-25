import { Router, type Request, type Response, type NextFunction } from "express";
import { db, orders, shopSettings } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const receiptUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
      cb(null, `receipt-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/image\/(jpeg|jpg|png|webp)/.test(file.mimetype)) cb(null, true);
    else cb(new Error("Only JPEG, PNG, and WEBP images are allowed"));
  },
});

function handleReceiptUpload(req: Request, res: Response, next: NextFunction) {
  receiptUpload.single("receipt")(req, res, (err: unknown) => {
    if (err) {
      const message = err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE"
        ? "حجم صورة الإيصال يجب ألا يتجاوز 5 ميجابايت"
        : "يجب رفع صورة JPG أو PNG أو WEBP فقط";
      res.status(400).json({ error: message });
      return;
    }
    next();
  });
}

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
router.post("/uploads/payment-receipt", handleReceiptUpload, (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "يجب رفع صورة إيصال الدفع" });
    return;
  }
  res.status(201).json({ url: `/api/uploads/${req.file.filename}` });
});

// POST /api/orders
router.post("/orders", async (req, res) => {
  try {
    const {
      customerName, phone, address, items, total, orderType, tableNumber,
      deliveryFee,
      paymentMethod, paymentReceiptUrl,
    } = req.body as {
      customerName?: string;
      phone?: string;
      address?: string;
      items?: unknown;
      total?: number;
      orderType?: string;
      tableNumber?: string;
      paymentMethod?: string;
      paymentReceiptUrl?: string;
      deliveryFee?: number;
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
    const normalizedOrderType = orderType === "dine-in" || orderType === "takeaway" || orderType === "delivery"
      ? orderType
      : null;
    if (!normalizedOrderType) {
      res.status(400).json({ error: "يجب اختيار نوع الطلب" });
      return;
    }
    const normalizedTableNumber = typeof tableNumber === "string" ? tableNumber.trim() : null;
    if (normalizedOrderType === "dine-in" && !normalizedTableNumber) {
      res.status(400).json({ error: "رقم الطاولة مطلوب للطلب داخل الكافيه" });
      return;
    }
    if (normalizedOrderType === "delivery" && !address?.trim()) {
      res.status(400).json({ error: "عنوان التوصيل مطلوب" });
      return;
    }
    const [currentSettings] = await db.select({
      deliveryFee: shopSettings.deliveryFee,
      freeDeliveryThreshold: shopSettings.freeDeliveryThreshold,
    }).from(shopSettings).limit(1);
    const subtotal = items.reduce((sum, item) => {
      const value = item as { price: number; qty: number };
      return sum + value.price * value.qty;
    }, 0);
    const configuredDeliveryFee = currentSettings?.deliveryFee ?? 0;
    const freeThreshold = currentSettings?.freeDeliveryThreshold;
    const expectedDeliveryFee = normalizedOrderType === "delivery" &&
      !(freeThreshold !== null && freeThreshold !== undefined && subtotal >= freeThreshold)
      ? configuredDeliveryFee
      : 0;
    if (deliveryFee !== undefined && (!Number.isInteger(deliveryFee) || deliveryFee !== expectedDeliveryFee)) {
      res.status(400).json({ error: "رسوم التوصيل غير صالحة" });
      return;
    }
    const expectedTotal = subtotal + expectedDeliveryFee;
    if (total !== expectedTotal) {
      res.status(400).json({ error: "الإجمالي لا يطابق تفاصيل الطلب ورسوم التوصيل" });
      return;
    }
    const normalizedPaymentMethod = paymentMethod === "cash" || paymentMethod === "instapay"
      ? paymentMethod
      : null;
    if (!normalizedPaymentMethod) {
      res.status(400).json({ error: "يجب اختيار طريقة الدفع" });
      return;
    }
    const normalizedReceiptUrl = typeof paymentReceiptUrl === "string"
      ? paymentReceiptUrl.trim()
      : "";
    if (normalizedPaymentMethod === "instapay" && !normalizedReceiptUrl) {
      res.status(400).json({ error: "إيصال InstaPay مطلوب قبل تأكيد الطلب" });
      return;
    }
    if (
      normalizedReceiptUrl &&
      !normalizedReceiptUrl.startsWith("/api/uploads/receipt-")
    ) {
      res.status(400).json({ error: "رابط إيصال الدفع غير صالح" });
      return;
    }
    const normalizedAddress = normalizedOrderType === "dine-in"
      ? `داخل الكافيه${address?.trim() ? ` — ${address.trim()}` : ""}`
      : normalizedOrderType === "delivery"
      ? address!.trim()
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
        paymentMethod: normalizedPaymentMethod,
        paymentReceiptUrl: normalizedReceiptUrl || null,
        deliveryFee: expectedDeliveryFee,
        status: "pending",
      })
      .returning();
    res.status(201).json({ order: newOrder });
  } catch (err) {
    console.error("Order Creation Error:", err);
    (req as any).log?.error?.(err, "create order error");
    res.status(500).json({ error: err instanceof Error ? err.message : "فشل في تسجيل الطلب" });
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