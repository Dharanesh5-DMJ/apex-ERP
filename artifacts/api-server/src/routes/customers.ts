import { Router } from "express";
import { eq, ilike, or } from "drizzle-orm";
import { db, customersTable, invoicesTable, invoiceItemsTable } from "@workspace/db";
import {
  ListCustomersQueryParams,
  CreateCustomerBody,
  GetCustomerParams,
  UpdateCustomerParams,
  UpdateCustomerBody,
  GetCustomerInvoicesParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

function formatCustomer(c: typeof customersTable.$inferSelect) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email ?? null,
    totalPurchases: c.totalPurchases,
    totalSpent: Number(c.totalSpent),
    createdAt: c.createdAt.toISOString(),
  };
}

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

// GET /customers
router.get("/customers", requireAuth, async (req, res): Promise<void> => {
  const queryParams = ListCustomersQueryParams.safeParse(req.query);
  const search = queryParams.success ? queryParams.data.search : undefined;

  let customers;
  if (search) {
    customers = await db
      .select()
      .from(customersTable)
      .where(or(ilike(customersTable.name, `%${search}%`), ilike(customersTable.phone, `%${search}%`)))
      .orderBy(customersTable.createdAt);
  } else {
    customers = await db.select().from(customersTable).orderBy(customersTable.createdAt);
  }

  res.json(customers.map(formatCustomer));
});

// POST /customers
router.post("/customers", requireAuth, async (req, res): Promise<void> => {
  const body = CreateCustomerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [customer] = await db
    .insert(customersTable)
    .values({ name: body.data.name, phone: body.data.phone, email: body.data.email })
    .returning();

  res.status(201).json(formatCustomer(customer));
});

// GET /customers/:id
router.get("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, params.data.id));
  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.json(formatCustomer(customer));
});

// PATCH /customers/:id
router.patch("/customers/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateCustomerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdateCustomerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [customer] = await db
    .update(customersTable)
    .set(body.data)
    .where(eq(customersTable.id, params.data.id))
    .returning();

  if (!customer) {
    res.status(404).json({ error: "Customer not found" });
    return;
  }

  res.json(formatCustomer(customer));
});

// GET /customers/:id/invoices
router.get("/customers/:id/invoices", requireAuth, async (req, res): Promise<void> => {
  const params = GetCustomerInvoicesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.customerId, params.data.id))
    .orderBy(invoicesTable.createdAt);

  const result = await Promise.all(
    invoices.map(async (inv) => {
      const items = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, inv.id));
      return formatInvoice(inv, items);
    })
  );

  res.json(result);
});

export default router;
