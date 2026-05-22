import { Router } from "express";
import { asc } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";

const router = Router();

router.get("/store/products", async (req, res): Promise<void> => {
  const products = await db.select().from(productsTable).orderBy(asc(productsTable.name));
  res.json(
    products.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      sku: p.sku,
      price: Number(p.price),
      taxRate: Number(p.taxRate),
      stock: p.stock,
    })),
  );
});

export default router;
