import { Router } from "express";
import { db, shopSettings } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

// GET /api/settings
router.get("/settings", async (_req, res) => {
  try {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    const [currentSettings] = await db.select().from(shopSettings).limit(1);
    res.json({ settings: currentSettings || {} });
  } catch (err) {
    res.status(500).json({ error: "فشل في جلب الإعدادات" });
  }
});

// PATCH /api/settings
router.patch("/settings", async (req, res) => {
  try {
    const {
      phone, phone2, address, locationUrl, instagramUrl, facebookUrl,
      openTime, closeTime, busyMode, happyHourActive, happyHourDiscount,
      happyHourEndsAt,
    } = req.body as Record<string, unknown>;
    const updates = Object.fromEntries(
      Object.entries({
        phone, phone2, address, locationUrl, instagramUrl, facebookUrl,
        openTime, closeTime, busyMode, happyHourActive, happyHourDiscount,
        happyHourEndsAt,
      }).filter(([, value]) => value !== undefined),
    );
    const [existing] = await db.select().from(shopSettings).limit(1);
    let updatedSettings;
    if (existing) {
      [updatedSettings] = await db
        .update(shopSettings)
        .set(updates)
        .where(eq(shopSettings.id, existing.id))
        .returning();
    } else {
      [updatedSettings] = await db.insert(shopSettings).values(req.body).returning();
    }
    res.json({ settings: updatedSettings });
  } catch (err) {
    (req as any).log?.error?.(err, "update settings error");
    res.status(500).json({ error: "فشل في تحديث الإعدادات" });
  }
});

export default router;