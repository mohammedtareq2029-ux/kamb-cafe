import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, users } from "@workspace/db";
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

    // Check duplicate username/email
    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: "هذا الإيميل مسجّل بالفعل" });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [user] = await db
      .insert(users)
      .values({
        email: email.toLowerCase().trim(),
        name: name.trim(),
        passwordHash,
      })
      .returning({ id: users.id, email: users.email, name: users.name });

    const token = signToken({ userId: user.id, email: user.email, name: user.name });
    res.status(201).json({ token, user });
  } catch (err) {
    (req as any).log?.error?.(err, "register error");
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
      .from(users)
      .where(eq(users.email, email.toLowerCase().trim()))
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
    (req as any).log?.error?.(err, "login error");
    res.status(500).json({ error: "حدث خطأ في الخادم" });
  }
});

// ── GET /api/auth/me ─────────────────────────────────────────────────────────
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: (req as any).user });
});

export default router;