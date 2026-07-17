import { Router } from "express";
import { db } from "@workspace/db";
import { kambSettings } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

// ── Helpers ───────────────────────────────────────────────────────────────────
async function getOrCreateSettings() {
  const rows = await db.select().from(kambSettings).limit(1);
  if (rows.length > 0) return rows[0];
  // Seed the default row on first access
  const [row] = await db.insert(kambSettings).values({}).returning();
  return row;
}

// ── GET /api/settings — public ────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const settings = await getOrCreateSettings();
    res.json({ settings });
  } catch (err) {
    req.log?.error(err, "fetch settings error");
    res.status(500).json({ error: "خطأ في جلب الإعدادات" });
  }
});

export { getOrCreateSettings };
export default router;
