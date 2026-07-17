import { Router } from "express";
import bcrypt from "bcryptjs";
import { db } from "@workspace/db";
import { kambUsers } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { signToken, requireAuth } from "../middleware/auth";

const router = Router();

// ── POST /api/auth/register ──────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  try {
    const { email, name, password } = req.body as {
      email?: string; name?: string; password?: string;
    };

    if (!email?.trim() || !name?.trim() || !password) {
      res.status(400).json({ error: "الاسم والإيميل وكلمة المرور مطلوبة" });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "كلمة المرور يجب أن تكون 6 أحرف على الأقل" });
      return;
    }

    // Check duplicate email
    const existing = await db
      .select({ id: kambUsers.id })
      .from(kambUsers)
      .where(eq(kambUsers.email, email.toLowerCase().trim()))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: "هذا الإيميل مسجّل بالفعل" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [user] = await db
      .insert(kambUsers)
      .values({ email: email.toLowerCase().trim(), name: name.trim(), passwordHash })
      .returning({ id: kambUsers.id, email: kambUsers.email, name: kambUsers.name });

    const token = signToken({ userId: user.id, email: user.email, name: user.name });
    res.status(201).json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error("register error:", err);
    res.status(500).json({ error: "حدث خطأ في الخادم" });
  }
});

// ── POST /api/auth/login ─────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body as { email?: string; password?: string };

    if (!email || !password) {
      res.status(400).json({ error: "الإيميل وكلمة المرور مطلوبان" });
      return;
    }

    const [user] = await db
      .select()
      .from(kambUsers)
      .where(eq(kambUsers.email, email.toLowerCase().trim()))
      .limit(1);

    if (!user) {
      res.status(401).json({ error: "الإيميل أو كلمة المرور غير صحيحة" });
      return;
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "الإيميل أو كلمة المرور غير صحيحة" });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email, name: user.name });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error("login error:", err);
    res.status(500).json({ error: "حدث خطأ في الخادم" });
  }
});

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
