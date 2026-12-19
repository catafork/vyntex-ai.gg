import assert from "node:assert/strict";
import test from "node:test";
import { seedWorkspace, emptyWorkspace } from "../src/lib/demo";
import {
  buildSmartBuyPlan,
  recordSale,
  recordPurchase,
  addCreditEntry,
  balanceFor,
  demandRows,
  revenue,
  paisa,
  validateProduct,
} from "../src/lib/domain";
const now = new Date("2026-12-19T10:00:00Z");
test("SmartBuy is deterministic and never overspends", () => {
  const w = seedWorkspace(now);
  for (const budget of [1, 100, 5000, 10000, 25000, 100000]) {
    const p = buildSmartBuyPlan(w, budget, 14, now);
    assert.deepEqual(p, buildSmartBuyPlan(w, budget, 14, now));
    assert.ok(p.spent <= p.budget);
    assert.equal(paisa(p.spent) + paisa(p.remaining), paisa(p.budget));
    assert.equal(
      paisa(p.spent),
      p.lines.reduce((n, l) => n + paisa(l.cost), 0),
    );
    p.lines.forEach((l) => {
      assert.ok(l.quantity > 0 && Number.isInteger(l.quantity));
      assert.equal(paisa(l.unitCost) * l.quantity, paisa(l.cost));
    });
  }
});
test("No history: minimum stock only, and skip unpriced items", () => {
  const w = emptyWorkspace();
  w.products = [
    {
      id: "a",
      name: "A",
      sku: "A",
      category: "Other",
      purchasePrice: 10,
      sellingPrice: 20,
      stock: 1,
      minStock: 4,
    },
    {
      id: "b",
      name: "B",
      sku: "B",
      category: "Other",
      purchasePrice: 0,
      sellingPrice: 20,
      stock: 0,
      minStock: 4,
    },
  ];
  const p = buildSmartBuyPlan(w, 100, 14, now);
  assert.equal(p.lines.length, 1);
  assert.equal(p.lines[0].quantity, 3);
  assert.equal(p.spent, 30);
  assert.ok(p.warnings.length >= 2);
});
test("Reject invalid budget or target", () => {
  assert.throws(() => buildSmartBuyPlan(seedWorkspace(now), 0, 14));
  assert.throws(() => buildSmartBuyPlan(seedWorkspace(now), 100, 0));
});
test("Sales aggregate lines, decrement stock and calculate revenue", () => {
  const w = seedWorkspace(now);
  const p = w.products[0];
  const newW = recordSale(
    w,
    [
      { productId: p.id, quantity: 1 },
      { productId: p.id, quantity: 2 },
    ],
    "cash",
    undefined,
    now.toISOString(),
  );
  assert.equal(newW.products[0].stock, p.stock - 3);
  assert.equal(newW.sales[0].total, p.sellingPrice * 3);
  assert.equal(newW.sales[0].lines.length, 1);
  assert.equal(revenue(newW.sales) - revenue(w.sales), p.sellingPrice * 3);
  assert.equal(w.products[0].stock, p.stock);
});
test("Overselling and invalid quantities fail", () => {
  const w = seedWorkspace(now);
  assert.throws(() =>
    recordSale(w, [{ productId: w.products[0].id, quantity: 9999 }], "cash"),
  );
  assert.throws(() =>
    recordSale(w, [{ productId: w.products[0].id, quantity: 0.5 }], "cash"),
  );
});
test("Credit sale adds balance and repayment cannot exceed it", () => {
  const w = seedWorkspace(now);
  const p = w.products[0],
    c = w.customers[0];
  const b = balanceFor(w, c.id);
  const x = recordSale(
    w,
    [{ productId: p.id, quantity: 1 }],
    "credit",
    c.id,
    now.toISOString(),
  );
  assert.equal(balanceFor(x, c.id), b + p.sellingPrice);
  const y = addCreditEntry(x, c.id, "payment", 10, "");
  assert.equal(balanceFor(y, c.id), b + p.sellingPrice - 10);
  assert.throws(() =>
    addCreditEntry(y, c.id, "payment", balanceFor(y, c.id) + 1, ""),
  );
});
test("Purchase updates stock and price, duplicate invoice fails", () => {
  const w = seedWorkspace(now);
  const p = w.products[0];
  const x = recordPurchase(
    w,
    "Supplier",
    "INV1",
    [{ productId: p.id, quantity: 3, unitCost: 100 }],
    now.toISOString(),
  );
  assert.equal(x.products[0].stock, p.stock + 3);
  assert.equal(x.products[0].purchasePrice, 100);
  assert.equal(x.purchases[0].total, 300);
  assert.throws(() =>
    recordPurchase(x, "supplier", "inv1", [
      { productId: p.id, quantity: 1, unitCost: 100 },
    ]),
  );
});
test("Forecast correctly identifies no history", () => {
  const w = seedWorkspace(now);
  w.sales = [];
  assert.ok(
    demandRows(w, now).every(
      (r) =>
        r.cover === null &&
        r.trend === "Insufficient data" &&
        r.dailyRate === 0,
    ),
  );
});
test("Product validation rejects duplicate SKU and negative stock", () => {
  const w = seedWorkspace(now);
  assert.throws(() =>
    validateProduct({ ...w.products[0], id: "new" }, w.products),
  );
  assert.throws(() =>
    validateProduct({ ...w.products[0], stock: -1 }, w.products),
  );
});
