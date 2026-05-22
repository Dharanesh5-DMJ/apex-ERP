import { Router } from "express";
import { eq, gte, lte, and, inArray } from "drizzle-orm";
import { db, invoicesTable, invoiceItemsTable, productsTable, customersTable, usersTable } from "@workspace/db";
import {
  ListInvoicesQueryParams,
  CreateInvoiceBody,
  GetInvoiceParams,
  UpdateInvoicePaymentParams,
  UpdateInvoicePaymentBody,
  ExportInvoicesQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

function formatInvoice(inv: typeof invoicesTable.$inferSelect, items: typeof invoiceItemsTable.$inferSelect[]) {
  return {
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    customerId: inv.customerId,
    customerName: inv.customerName,
    customerPhone: inv.customerPhone,
    subtotal: Number(inv.subtotal),
    taxAmount: Number(inv.taxAmount),
    discountAmount: Number(inv.discountAmount),
    total: Number(inv.total),
    paymentStatus: inv.paymentStatus,
    paymentMethod: inv.paymentMethod,
    notes: inv.notes ?? null,
    createdAt: inv.createdAt.toISOString(),
    createdByName: inv.createdByName ?? null,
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

async function generateInvoiceNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await db.$count(invoicesTable);
  const seq = String(count + 1).padStart(4, "0");
  return `INV-${year}-${seq}`;
}

// GET /invoices/export (must come before /invoices/:id)
router.get("/invoices/export", requireAuth, async (req, res): Promise<void> => {
  const queryParams = ExportInvoicesQueryParams.safeParse(req.query);
  const params = queryParams.success ? queryParams.data : {};

  const conditions = [];
  if (params.startDate) conditions.push(gte(invoicesTable.createdAt, new Date(params.startDate)));
  if (params.endDate) {
    const end = new Date(params.endDate);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(invoicesTable.createdAt, end));
  }
  if (params.status) conditions.push(eq(invoicesTable.paymentStatus, params.status as "PAID" | "PARTIALLY_PAID" | "PENDING" | "FAILED"));

  const invoices = conditions.length > 0
    ? await db.select().from(invoicesTable).where(and(...conditions)).orderBy(invoicesTable.createdAt)
    : await db.select().from(invoicesTable).orderBy(invoicesTable.createdAt);

  const rows = [
    ["Invoice Number", "Customer Name", "Phone", "Subtotal", "Tax", "Discount", "Total", "Payment Status", "Payment Method", "Date"].join(","),
    ...invoices.map((inv) => [
      inv.invoiceNumber,
      `"${inv.customerName}"`,
      inv.customerPhone,
      Number(inv.subtotal).toFixed(2),
      Number(inv.taxAmount).toFixed(2),
      Number(inv.discountAmount).toFixed(2),
      Number(inv.total).toFixed(2),
      inv.paymentStatus,
      inv.paymentMethod,
      inv.createdAt.toISOString(),
    ].join(",")),
  ];

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="invoices-${Date.now()}.csv"`);
  res.send("\uFEFF" + rows.join("\n"));
});

// GET /invoices
router.get("/invoices", requireAuth, async (req, res): Promise<void> => {
  const queryParams = ListInvoicesQueryParams.safeParse(req.query);
  const params = queryParams.success ? queryParams.data : {};

  const conditions = [];
  if (params.status) conditions.push(eq(invoicesTable.paymentStatus, params.status as "PAID" | "PARTIALLY_PAID" | "PENDING" | "FAILED"));
  if (params.startDate) conditions.push(gte(invoicesTable.createdAt, new Date(params.startDate)));
  if (params.endDate) {
    const end = new Date(params.endDate);
    end.setHours(23, 59, 59, 999);
    conditions.push(lte(invoicesTable.createdAt, end));
  }
  if (params.customerId) conditions.push(eq(invoicesTable.customerId, params.customerId));

  const invoices = conditions.length > 0
    ? await db.select().from(invoicesTable).where(and(...conditions)).orderBy(invoicesTable.createdAt)
    : await db.select().from(invoicesTable).orderBy(invoicesTable.createdAt);

  const result = await Promise.all(
    invoices.map(async (inv) => {
      const items = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, inv.id));
      return formatInvoice(inv, items);
    })
  );

  res.json(result);
});

// POST /invoices
router.post("/invoices", requireAuth, async (req, res): Promise<void> => {
  const body = CreateInvoiceBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const { customerId, items, discountAmount = 0, paymentMethod, paymentStatus = "PENDING", notes } = body.data;

  // Check customer exists
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, customerId));
  if (!customer) {
    res.status(400).json({ error: "Customer not found" });
    return;
  }

  // Load products and validate stock
  const productIds = items.map((i) => i.productId);
  const products = await db.select().from(productsTable).where(inArray(productsTable.id, productIds));
  const productMap = new Map(products.map((p) => [p.id, p]));

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      res.status(400).json({ error: `Product ${item.productId} not found` });
      return;
    }
    if (product.stock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for ${product.name}. Available: ${product.stock}` });
      return;
    }
  }

  // Calculate totals
  let subtotal = 0;
  let taxTotal = 0;
  const lineItems = items.map((item) => {
    const product = productMap.get(item.productId)!;
    const price = Number(product.price);
    const tax = Number(product.taxRate);
    const lineSubtotal = price * item.quantity;
    const lineTax = lineSubtotal * (tax / 100);
    subtotal += lineSubtotal;
    taxTotal += lineTax;
    return {
      productId: product.id,
      productName: product.name,
      productSku: product.sku,
      unitPrice: price,
      taxRate: tax,
      quantity: item.quantity,
      subtotal: lineSubtotal,
      taxAmount: lineTax,
    };
  });

  const total = subtotal + taxTotal - discountAmount;
  const invoiceNumber = await generateInvoiceNumber();

  const createdByName = req.user
    ? (await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, req.user.userId)))[0]?.name ?? null
    : null;

  // Insert invoice
  const [invoice] = await db
    .insert(invoicesTable)
    .values({
      invoiceNumber,
      customerId,
      customerName: customer.name,
      customerPhone: customer.phone,
      subtotal: String(subtotal),
      taxAmount: String(taxTotal),
      discountAmount: String(discountAmount),
      total: String(total),
      paymentStatus: paymentStatus as "PAID" | "PARTIALLY_PAID" | "PENDING" | "FAILED",
      paymentMethod: paymentMethod as "CASH" | "CARD" | "UPI" | "WALLET",
      notes: notes ?? null,
      createdById: req.user?.userId ?? null,
      createdByName,
    })
    .returning();

  // Insert line items
  const insertedItems = await db
    .insert(invoiceItemsTable)
    .values(lineItems.map((li) => ({
      invoiceId: invoice.id,
      productId: li.productId,
      productName: li.productName,
      productSku: li.productSku,
      unitPrice: String(li.unitPrice),
      taxRate: String(li.taxRate),
      quantity: li.quantity,
      subtotal: String(li.subtotal),
      taxAmount: String(li.taxAmount),
    })))
    .returning();

  // Deduct stock
  for (const item of items) {
    const product = productMap.get(item.productId)!;
    await db
      .update(productsTable)
      .set({ stock: product.stock - item.quantity })
      .where(eq(productsTable.id, item.productId));
  }

  // Update customer stats
  await db
    .update(customersTable)
    .set({
      totalPurchases: customer.totalPurchases + 1,
      totalSpent: String(Number(customer.totalSpent) + total),
    })
    .where(eq(customersTable.id, customerId));

  res.status(201).json(formatInvoice(invoice, insertedItems));
});

// GET /invoices/:id
router.get("/invoices/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetInvoiceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [invoice] = await db.select().from(invoicesTable).where(eq(invoicesTable.id, params.data.id));
  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const items = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, invoice.id));
  res.json(formatInvoice(invoice, items));
});

// PATCH /invoices/:id/payment
router.patch("/invoices/:id/payment", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateInvoicePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateInvoicePaymentBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const updates: Partial<{ paymentStatus: "PAID" | "PARTIALLY_PAID" | "PENDING" | "FAILED"; paymentMethod: "CASH" | "CARD" | "UPI" | "WALLET" }> = {
    paymentStatus: body.data.paymentStatus as "PAID" | "PARTIALLY_PAID" | "PENDING" | "FAILED",
  };
  if (body.data.paymentMethod) {
    updates.paymentMethod = body.data.paymentMethod as "CASH" | "CARD" | "UPI" | "WALLET";
  }

  const [invoice] = await db
    .update(invoicesTable)
    .set(updates)
    .where(eq(invoicesTable.id, params.data.id))
    .returning();

  if (!invoice) {
    res.status(404).json({ error: "Invoice not found" });
    return;
  }

  const items = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, invoice.id));
  res.json(formatInvoice(invoice, items));
});

export default router;
