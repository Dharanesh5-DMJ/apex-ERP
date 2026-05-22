import { Router } from "express";
import { eq, desc, and, inArray } from "drizzle-orm";
import { db, ordersTable, orderItemsTable, productsTable, usersTable } from "@workspace/db";
import { requireAuth, requireRole } from "../middlewares/requireAuth";
import { z } from "zod";

const router = Router();

const OrderItemInputSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive(),
});

const OrderInputSchema = z.object({
  items: z.array(OrderItemInputSchema).min(1),
  shippingAddress: z.string().min(5),
  customerPhone: z.string().min(5),
  paymentMethod: z.enum(["CASH", "CARD", "UPI", "WALLET", "ONLINE"]).optional().default("ONLINE"),
  notes: z.string().optional(),
});

const OrderStatusUpdateSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
  notes: z.string().optional(),
});

type DbOrder = typeof ordersTable.$inferSelect;
type DbOrderItem = typeof orderItemsTable.$inferSelect;

function formatOrder(order: DbOrder, items: DbOrderItem[]) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.userId,
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    shippingAddress: order.shippingAddress,
    subtotal: Number(order.subtotal),
    taxAmount: Number(order.taxAmount),
    discountAmount: Number(order.discountAmount),
    total: Number(order.total),
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    status: order.status,
    notes: order.notes ?? null,
    createdAt: order.createdAt.toISOString(),
    items: items.map((it) => ({
      id: it.id,
      productId: it.productId,
      productName: it.productName,
      productSku: it.productSku,
      unitPrice: Number(it.unitPrice),
      taxRate: Number(it.taxRate),
      quantity: it.quantity,
      subtotal: Number(it.subtotal),
      taxAmount: Number(it.taxAmount),
    })),
  };
}

async function generateOrderNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.$count(ordersTable);
  const seq = String(count + 1).padStart(4, "0");
  return `ORD-${year}-${seq}`;
}

// POST /orders — customer places an order
router.post("/orders", requireAuth, requireRole("CUSTOMER"), async (req, res): Promise<void> => {
  if (!req.user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const parsed = OrderInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Validation error" });
    return;
  }

  const { items: itemInputs, shippingAddress, customerPhone, paymentMethod, notes } = parsed.data;

  const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, req.user.userId));
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const productIds = itemInputs.map((i) => i.productId);
  const products = await db.select().from(productsTable).where(inArray(productsTable.id, productIds));
  const productMap = new Map(products.map((p) => [p.id, p]));

  for (const item of itemInputs) {
    const product = productMap.get(item.productId);
    if (!product) { res.status(400).json({ error: `Product ${item.productId} not found` }); return; }
    if (product.stock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for "${product.name}". Available: ${product.stock}` });
      return;
    }
  }

  let subtotal = 0;
  let taxAmount = 0;
  const lineItems = itemInputs.map((item) => {
    const product = productMap.get(item.productId)!;
    const unitPrice = Number(product.price);
    const taxRate = Number(product.taxRate);
    const lineSubtotal = unitPrice * item.quantity;
    const lineTax = (lineSubtotal * taxRate) / 100;
    subtotal += lineSubtotal;
    taxAmount += lineTax;
    return { product, item, unitPrice, taxRate, lineSubtotal, lineTax };
  });

  const total = subtotal + taxAmount;
  const orderNumber = await generateOrderNumber();

  const result = await db.transaction(async (tx) => {
    const [order] = await tx
      .insert(ordersTable)
      .values({
        orderNumber,
        userId: req.user!.userId,
        customerName: dbUser.name,
        customerEmail: dbUser.email,
        customerPhone,
        shippingAddress,
        subtotal: subtotal.toFixed(2),
        taxAmount: taxAmount.toFixed(2),
        discountAmount: "0.00",
        total: total.toFixed(2),
        paymentStatus: "PAID",
        paymentMethod: paymentMethod ?? "ONLINE",
        status: "CONFIRMED",
        notes: notes ?? null,
      })
      .returning();

    const insertedItems = await tx
      .insert(orderItemsTable)
      .values(
        lineItems.map(({ product, item, unitPrice, taxRate, lineSubtotal, lineTax }) => ({
          orderId: order.id,
          productId: product.id,
          productName: product.name,
          productSku: product.sku,
          unitPrice: unitPrice.toFixed(2),
          taxRate: taxRate.toFixed(2),
          quantity: item.quantity,
          subtotal: lineSubtotal.toFixed(2),
          taxAmount: lineTax.toFixed(2),
        })),
      )
      .returning();

    for (const { product, item } of lineItems) {
      await tx
        .update(productsTable)
        .set({ stock: product.stock - item.quantity })
        .where(eq(productsTable.id, product.id));
    }

    return { order, items: insertedItems };
  });

  res.status(201).json(formatOrder(result.order, result.items));
});

// GET /orders/my — customer's own orders (must be before /orders/:id)
router.get("/orders/my", requireAuth, requireRole("CUSTOMER"), async (req, res): Promise<void> => {
  if (!req.user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const orders = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.userId, req.user.userId))
    .orderBy(desc(ordersTable.createdAt));

  const out = await Promise.all(
    orders.map(async (o) => {
      const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, o.id));
      return formatOrder(o, items);
    }),
  );

  res.json(out);
});

// GET /orders/my/:id
router.get("/orders/my/:id", requireAuth, requireRole("CUSTOMER"), async (req, res): Promise<void> => {
  if (!req.user) { res.status(401).json({ error: "Unauthorized" }); return; }
  const id = parseInt(req.params["id"] as string, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(and(eq(ordersTable.id, id), eq(ordersTable.userId, req.user.userId)));
  if (!order) { res.status(404).json({ error: "Order not found" }); return; }

  const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
  res.json(formatOrder(order, items));
});

// GET /orders — list all (admin/staff)
router.get(
  "/orders",
  requireAuth,
  requireRole("ADMIN", "STAFF"),
  async (req, res): Promise<void> => {
    const { status } = req.query as { status?: string };

    const orders = status
      ? await db
          .select()
          .from(ordersTable)
          .where(
            eq(
              ordersTable.status,
              status as "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED",
            ),
          )
          .orderBy(desc(ordersTable.createdAt))
      : await db.select().from(ordersTable).orderBy(desc(ordersTable.createdAt));

    const out = await Promise.all(
      orders.map(async (o) => {
        const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, o.id));
        return formatOrder(o, items);
      }),
    );

    res.json(out);
  },
);

// GET /orders/:id (admin/staff)
router.get(
  "/orders/:id",
  requireAuth,
  requireRole("ADMIN", "STAFF"),
  async (req, res): Promise<void> => {
    const id = parseInt(req.params["id"] as string, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const [order] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!order) { res.status(404).json({ error: "Order not found" }); return; }

    const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, order.id));
    res.json(formatOrder(order, items));
  },
);

// PATCH /orders/:id/status (admin/staff)
router.patch(
  "/orders/:id/status",
  requireAuth,
  requireRole("ADMIN", "STAFF"),
  async (req, res): Promise<void> => {
    const id = parseInt(req.params["id"] as string, 10);
    if (isNaN(id)) { res.status(400).json({ error: "Invalid ID" }); return; }

    const parsed = OrderStatusUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Validation error" });
      return;
    }

    const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!existing) { res.status(404).json({ error: "Order not found" }); return; }

    const updateData: Partial<typeof ordersTable.$inferInsert> = { status: parsed.data.status };
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;

    const [updated] = await db
      .update(ordersTable)
      .set(updateData)
      .where(eq(ordersTable.id, id))
      .returning();
    const items = await db.select().from(orderItemsTable).where(eq(orderItemsTable.orderId, id));
    res.json(formatOrder(updated, items));
  },
);

export default router;
