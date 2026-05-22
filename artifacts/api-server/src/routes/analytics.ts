import { Router } from "express";
import { gte, lte, and, eq, sql } from "drizzle-orm";
import { db, invoicesTable, invoiceItemsTable, productsTable } from "@workspace/db";
import { GetSalesDataQueryParams } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/requireAuth";

const router = Router();

// GET /analytics/dashboard
router.get("/analytics/dashboard", requireAuth, async (_req, res): Promise<void> => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Today's stats
  const todayInvoices = await db
    .select()
    .from(invoicesTable)
    .where(gte(invoicesTable.createdAt, startOfToday));

  const todayRevenue = todayInvoices
    .filter((i) => i.paymentStatus === "PAID" || i.paymentStatus === "PARTIALLY_PAID")
    .reduce((sum, i) => sum + Number(i.total), 0);

  // Monthly stats
  const monthlyInvoices = await db
    .select()
    .from(invoicesTable)
    .where(gte(invoicesTable.createdAt, startOfMonth));

  const monthlyRevenue = monthlyInvoices
    .filter((i) => i.paymentStatus === "PAID" || i.paymentStatus === "PARTIALLY_PAID")
    .reduce((sum, i) => sum + Number(i.total), 0);

  // Pending payments
  const pendingInvoices = await db
    .select()
    .from(invoicesTable)
    .where(eq(invoicesTable.paymentStatus, "PENDING"));

  const pendingAmount = pendingInvoices.reduce((sum, i) => sum + Number(i.total), 0);

  // Top product (by units sold all time)
  const allItems = await db.select().from(invoiceItemsTable);
  const productUnits = new Map<number, { name: string; units: number }>();
  for (const item of allItems) {
    const existing = productUnits.get(item.productId) ?? { name: item.productName, units: 0 };
    productUnits.set(item.productId, { name: item.productName, units: existing.units + item.quantity });
  }

  let topProductId = 0;
  let topProductName = "N/A";
  let topProductUnits = 0;
  for (const [id, { name, units }] of productUnits) {
    if (units > topProductUnits) {
      topProductId = id;
      topProductName = name;
      topProductUnits = units;
    }
  }

  // Stock levels
  const products = await db.select().from(productsTable).orderBy(productsTable.id);
  const stockLevels = products.map((p) => ({
    productId: p.id,
    productName: p.name,
    stock: p.stock,
  }));

  // Recent invoices (last 5)
  const recentRaw = await db
    .select()
    .from(invoicesTable)
    .orderBy(sql`${invoicesTable.createdAt} DESC`)
    .limit(5);

  const recentInvoices = await Promise.all(
    recentRaw.map(async (inv) => {
      const items = await db.select().from(invoiceItemsTable).where(eq(invoiceItemsTable.invoiceId, inv.id));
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
    })
  );

  res.json({
    todayRevenue,
    todayInvoices: todayInvoices.length,
    monthlyRevenue,
    monthlyInvoices: monthlyInvoices.length,
    pendingPaymentsCount: pendingInvoices.length,
    pendingPaymentsAmount: pendingAmount,
    topProductId,
    topProductName,
    topProductUnits,
    stockLevels,
    recentInvoices,
  });
});

// GET /analytics/sales
router.get("/analytics/sales", requireAuth, async (req, res): Promise<void> => {
  const queryParams = GetSalesDataQueryParams.safeParse(req.query);
  const params = queryParams.success ? queryParams.data : {};

  const now = new Date();
  let startDate: Date;
  let endDate: Date = now;

  if (params.period === "daily") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  } else if (params.period === "weekly") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 27);
  } else if (params.period === "monthly") {
    startDate = new Date(now.getFullYear(), 0, 1);
  } else if (params.startDate && params.endDate) {
    startDate = new Date(params.startDate);
    endDate = new Date(params.endDate);
    endDate.setHours(23, 59, 59, 999);
  } else {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
  }

  const invoices = await db
    .select()
    .from(invoicesTable)
    .where(and(gte(invoicesTable.createdAt, startDate), lte(invoicesTable.createdAt, endDate)))
    .orderBy(invoicesTable.createdAt);

  // Group by date
  const grouped = new Map<string, { revenue: number; count: number }>();
  for (const inv of invoices) {
    const dateKey = inv.createdAt.toISOString().split("T")[0];
    const existing = grouped.get(dateKey) ?? { revenue: 0, count: 0 };
    const revenue = inv.paymentStatus === "PAID" || inv.paymentStatus === "PARTIALLY_PAID"
      ? Number(inv.total)
      : 0;
    grouped.set(dateKey, { revenue: existing.revenue + revenue, count: existing.count + 1 });
  }

  const result = Array.from(grouped.entries()).map(([date, { revenue, count }]) => ({
    date,
    revenue,
    invoiceCount: count,
  }));

  res.json(result);
});

// GET /analytics/products
router.get("/analytics/products", requireAuth, async (_req, res): Promise<void> => {
  const products = await db.select().from(productsTable).orderBy(productsTable.id);
  const allItems = await db.select().from(invoiceItemsTable);

  // Only count items on paid/partially-paid invoices
  const paidInvoiceIds = new Set(
    (await db.select({ id: invoicesTable.id }).from(invoicesTable)
      .where(sql`${invoicesTable.paymentStatus} IN ('PAID', 'PARTIALLY_PAID')`)
    ).map((i) => i.id)
  );

  const productStats = new Map<number, { units: number; revenue: number }>();
  for (const item of allItems) {
    if (!paidInvoiceIds.has(item.invoiceId)) continue;
    const existing = productStats.get(item.productId) ?? { units: 0, revenue: 0 };
    productStats.set(item.productId, {
      units: existing.units + item.quantity,
      revenue: existing.revenue + Number(item.subtotal),
    });
  }

  const totalRevenue = Array.from(productStats.values()).reduce((s, v) => s + v.revenue, 0);

  const result = products.map((p) => {
    const stats = productStats.get(p.id) ?? { units: 0, revenue: 0 };
    return {
      productId: p.id,
      productName: p.name,
      totalUnits: stats.units,
      totalRevenue: stats.revenue,
      percentage: totalRevenue > 0 ? Math.round((stats.revenue / totalRevenue) * 100) : 0,
    };
  });

  res.json(result);
});

export default router;
