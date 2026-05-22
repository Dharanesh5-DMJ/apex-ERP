# Apex ERP

A production-ready enterprise-level Billing + Inventory + POS ERP system for retail businesses with 4 fixed products, JWT authentication, and full analytics.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/apex-erp run dev` — run the frontend (uses PORT env)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Demo Credentials

| Role       | Email                    | Password      |
|------------|--------------------------|---------------|
| Admin      | admin@apexerp.com        | admin123      |
| Staff      | staff@apexerp.com        | staff123      |
| Accountant | accounts@apexerp.com     | accounts123   |
| Customer   | (self-register at /register) | —          |

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + shadcn/ui + Wouter + Recharts
- API: Express 5 + JWT (bcryptjs + jsonwebtoken)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — API contract source of truth
- `lib/db/src/schema/` — Drizzle table definitions (users, sessions, products, customers, invoices, invoice-items)
- `artifacts/api-server/src/routes/` — Express route handlers (auth, products, customers, invoices, users, analytics)
- `artifacts/api-server/src/lib/auth.ts` — JWT helpers (sign/verify access + refresh tokens)
- `artifacts/api-server/src/middlewares/requireAuth.ts` — auth middleware + role guard
- `artifacts/apex-erp/src/pages/` — Frontend pages (login, dashboard, pos, invoices, customers, inventory, users, reports)

## Architecture decisions

- JWT access tokens (15 min) + refresh tokens (7 days) stored in DB sessions table
- 4 fixed products seeded at startup — SKUs PRD-001 to PRD-004
- Invoice numbers auto-generated as INV-{YEAR}-{SEQ}
- Invoice snapshots store product name/price/tax at time of sale (immutable history)
- Stock decremented atomically on invoice creation; 0-stock products are blocked at API level

## Product

- **POS interface**: Click products to add to cart, select customer, apply discount, choose payment method, checkout
- **Dashboard**: Today's revenue, monthly stats, pending payments, top product, stock alerts, recent invoices
- **Invoices**: Full billing history with INV-XXXX numbering, status tracking (PAID/PENDING/PARTIALLY_PAID/FAILED)
- **Customers**: Customer profiles with full purchase history
- **Inventory**: 4-product catalog with stock management and low-stock alerts
- **Reports**: Date-range sales charts, product breakdown analytics, CSV export
- **User Management**: ADMIN/STAFF/ACCOUNTANT roles with JWT-protected routes
- **Storefront** (`/store`): Public product browsing, cart (localStorage), checkout with address+payment, order history; CUSTOMER role
- **Order Management** (`/orders`): Admin/Staff view of all online orders with status update pipeline

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm run typecheck:libs` after adding new DB schema files before running api-server typecheck
- The 4 products are seeded via SQL — do not delete them
- Re-run codegen after any OpenAPI spec change: `pnpm --filter @workspace/api-spec run codegen`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
