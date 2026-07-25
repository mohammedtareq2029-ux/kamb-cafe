import { Router, type Request, type Response } from "express";
import { db, products } from "@workspace/db";

const router = Router();

// GET /api/menu
router.get("/menu", async (_req: Request, res: Response) => {
  try {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
    const allProducts = await db.select().from(products).orderBy(products.sortOrder);
    res.json({ products: allProducts });
  } catch (err) {
    res.status(500).json({ error: "فشل في جلب المنيو" });
  }
});

// GET /api/products
router.get("/products", async (_req: Request, res: Response) => {
  try {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    const allProducts = await db.select().from(products).orderBy(products.sortOrder);
    res.json({ products: allProducts });
  } catch (err) {
    res.status(500).json({ error: "فشل في جلب المنتجات" });
  }
});

export default router;
