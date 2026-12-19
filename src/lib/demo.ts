import type { Workspace, Product, Sale, SaleLine } from "./types";
import { daysAgo, paisa, rupees } from "./domain";
// Explicitly synthetic demonstration fixtures, not real retailer records.
const fixtureProducts: Product[] = [
  {
    id: "p1",
    name: "Basmati Rice 5kg",
    sku: "RICE-005",
    category: "Staples",
    purchasePrice: 620,
    sellingPrice: 750,
    stock: 7,
    minStock: 18,
  },
  {
    id: "p2",
    name: "Sunflower Oil 1L",
    sku: "OIL-001",
    category: "Staples",
    purchasePrice: 195,
    sellingPrice: 240,
    stock: 12,
    minStock: 25,
  },
  {
    id: "p3",
    name: "Wai Wai Noodles",
    sku: "NDL-001",
    category: "Instant food",
    purchasePrice: 17,
    sellingPrice: 25,
    stock: 42,
    minStock: 60,
  },
  {
    id: "p4",
    name: "Dairy Milk 500ml",
    sku: "MLK-500",
    category: "Dairy",
    purchasePrice: 45,
    sellingPrice: 60,
    stock: 0,
    minStock: 20,
  },
  {
    id: "p5",
    name: "Masala Tea 250g",
    sku: "TEA-250",
    category: "Beverages",
    purchasePrice: 180,
    sellingPrice: 230,
    stock: 26,
    minStock: 12,
  },
  {
    id: "p6",
    name: "Lentils 1kg",
    sku: "LNT-001",
    category: "Staples",
    purchasePrice: 145,
    sellingPrice: 185,
    stock: 22,
    minStock: 12,
  },
  {
    id: "p7",
    name: "Bath Soap 100g",
    sku: "SOP-100",
    category: "Household",
    purchasePrice: 48,
    sellingPrice: 65,
    stock: 19,
    minStock: 10,
  },
  {
    id: "p8",
    name: "Biscuits 100g",
    sku: "BIS-100",
    category: "Instant food",
    purchasePrice: 28,
    sellingPrice: 40,
    stock: 55,
    minStock: 20,
  },
  {
    id: "p9",
    name: "Sugar 1kg",
    sku: "SGR-001",
    category: "Staples",
    purchasePrice: 95,
    sellingPrice: 115,
    stock: 28,
    minStock: 14,
  },
  {
    id: "p10",
    name: "Mineral Water 1L",
    sku: "WTR-001",
    category: "Beverages",
    purchasePrice: 18,
    sellingPrice: 30,
    stock: 30,
    minStock: 20,
  },
  {
    id: "p11",
    name: "Dishwash Bar",
    sku: "DSH-001",
    category: "Household",
    purchasePrice: 35,
    sellingPrice: 50,
    stock: 5,
    minStock: 10,
  },
  {
    id: "p12",
    name: "Ghee 500g",
    sku: "GHE-500",
    category: "Dairy",
    purchasePrice: 390,
    sellingPrice: 475,
    stock: 17,
    minStock: 5,
  },
];
export function emptyWorkspace(
  owner = "Retailer",
  name = "My Shop",
): Workspace {
  return {
    version: 1,
    shop: { name, owner, language: "en", currency: "NPR" },
    products: [],
    sales: [],
    purchases: [],
    movements: [],
    customers: [],
    credit: [],
    fixture: false,
  };
}
export function seedWorkspace(now = new Date()): Workspace {
  const products = fixtureProducts.map((p) => ({ ...p }));
  const sales: Sale[] = [];
  // Repeatable pattern across 30 days; timestamps are relative to opening the demo.
  for (let d = 0; d < 30; d++) {
    const count = 2 + (d % 3);
    for (let k = 0; k < count; k++) {
      const date = daysAgo(d, now);
      date.setHours(
        d === 0 ? Math.max(0, now.getHours() - k - 1) : 9 + k * 3,
        d === 0 ? 0 : 15,
        0,
        0,
      );
      const lines: SaleLine[] = [];
      for (let j = 0; j < 2 + (k % 2); j++) {
        let idx = (d * 3 + k * 2 + j * 4) % products.length;
        const p = products[idx];
        lines.push({
          productId: p.id,
          name: p.name,
          quantity: 1 + ((d + k + j * 2) % 5),
          unitPrice: p.sellingPrice,
        });
      }
      sales.push({
        id: "DEMO-" + d.toString().padStart(2, "0") + "-" + k,
        date: date.toISOString(),
        lines,
        payment: k % 3 === 1 ? "digital" : "cash",
        total: rupees(
          lines.reduce((n, l) => n + paisa(l.unitPrice) * l.quantity, 0),
        ),
      });
    }
  }
  sales.sort((a, b) => b.date.localeCompare(a.date));
  const customers = [
    { id: "c1", name: "Aarav Sharma", phone: "", note: "Demo customer" },
    { id: "c2", name: "Sita Rai", phone: "", note: "Demo customer" },
    { id: "c3", name: "Bikash Thapa", phone: "", note: "Demo customer" },
  ];
  return {
    version: 1,
    shop: {
      name: "Himalayan Mart",
      owner: "Shop owner",
      language: "en",
      currency: "NPR",
    },
    products,
    sales,
    purchases: [],
    movements: [],
    customers,
    credit: [
      {
        id: "d1",
        date: daysAgo(3, now).toISOString(),
        customerId: "c1",
        kind: "credit",
        amount: 1450,
        note: "Illustrative credit balance",
      },
      {
        id: "d2",
        date: daysAgo(2, now).toISOString(),
        customerId: "c2",
        kind: "credit",
        amount: 860,
        note: "Illustrative credit balance",
      },
      {
        id: "d3",
        date: daysAgo(1, now).toISOString(),
        customerId: "c1",
        kind: "payment",
        amount: 500,
        note: "Illustrative repayment",
      },
      {
        id: "d4",
        date: daysAgo(1, now).toISOString(),
        customerId: "c3",
        kind: "credit",
        amount: 320,
        note: "Illustrative credit balance",
      },
    ],
    fixture: true,
  };
}
