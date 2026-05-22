import { db, usersTable, productsTable } from "@workspace/db";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // Seed 4 fixed products
  const existingProducts = await db.select().from(productsTable);
  if (existingProducts.length === 0) {
    await db.insert(productsTable).values([
      {
        name: "Premium Wireless Headphones",
        description: "Over-ear noise-cancelling headphones with 30hr battery life",
        sku: "PRD-001",
        price: "4999.00",
        taxRate: "18",
        stock: 50,
      },
      {
        name: "Smart Fitness Watch",
        description: "Heart rate monitor, GPS, and 7-day battery",
        sku: "PRD-002",
        price: "8999.00",
        taxRate: "18",
        stock: 30,
      },
      {
        name: "Portable Bluetooth Speaker",
        description: "360-degree sound, waterproof, 12hr playback",
        sku: "PRD-003",
        price: "2499.00",
        taxRate: "18",
        stock: 75,
      },
      {
        name: "USB-C Fast Charger Hub",
        description: "7-in-1 hub with 100W PD, HDMI, USB 3.0 ports",
        sku: "PRD-004",
        price: "1599.00",
        taxRate: "18",
        stock: 100,
      },
    ]);
    console.log("Products seeded.");
  } else {
    console.log("Products already exist, skipping.");
  }

  // Seed admin user
  const existingUsers = await db.select().from(usersTable);
  if (existingUsers.length === 0) {
    const passwordHash = await bcrypt.hash("admin123", 12);
    await db.insert(usersTable).values([
      {
        name: "Admin User",
        email: "admin@apexerp.com",
        passwordHash,
        role: "ADMIN",
      },
      {
        name: "Sales Staff",
        email: "staff@apexerp.com",
        passwordHash: await bcrypt.hash("staff123", 12),
        role: "STAFF",
      },
      {
        name: "Accountant",
        email: "accounts@apexerp.com",
        passwordHash: await bcrypt.hash("accounts123", 12),
        role: "ACCOUNTANT",
      },
    ]);
    console.log("Users seeded.");
  } else {
    console.log("Users already exist, skipping.");
  }

  console.log("Seeding complete!");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
