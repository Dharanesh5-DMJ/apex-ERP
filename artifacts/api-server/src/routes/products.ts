import { Router } from "express";
import { eq } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import { UpdateProductParams, UpdateProductBody } from "@workspace/api-zod";
import { requireAuth, requireRole } from "../middlewares/requireAuth";

const router = Router();

function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    sku: p.sku,
    price: Number(p.price),
    taxRate: Number(p.taxRate),
    stock: p.stock,
  };
}

// GET /products
router.get("/products", requireAuth, async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).orderBy(productsTable.id);
  res.json(products.map(formatProduct));
});

// PATCH /products/:id
router.patch("/products/:id", requireAuth, requireRole("ADMIN"), async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateProductBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Partial<{ price: string; stock: number; taxRate: string }> = {};
  if (body.data.price !== undefined) updates.price = String(body.data.price);
  if (body.data.stock !== undefined) updates.stock = body.data.stock;
  if (body.data.taxRate !== undefined) updates.taxRate = String(body.data.taxRate);

  const [product] = await db
    .update(productsTable)
    .set(updates)
    .where(eq(productsTable.id, params.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }

  res.json(formatProduct(product));
});

export default router;
