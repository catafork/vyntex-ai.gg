import type {
  Workspace,
  Product,
  Sale,
  SaleLine,
  PurchasePlan,
  PlanLine,
  PurchaseLine,
  CreditEntry,
} from "./types";
export const id = () => crypto.randomUUID();
export const paisa = (n: number) => Math.round(n * 100);
export const rupees = (n: number) => n / 100;
export const npr = (n: number, digits = 0) =>
  "NPR " +
  new Intl.NumberFormat("en-NP", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
export const shortNpr = (n: number) =>
  n >= 100000
    ? "NPR " + (n / 100000).toFixed(1) + "L"
    : n >= 1000
      ? "NPR " + (n / 1000).toFixed(1) + "k"
      : npr(n);
export const fmtDate = (s: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(s));
export const dateKey = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
export const daysAgo = (days: number, base = new Date()) => {
  const d = new Date(base);
  d.setDate(d.getDate() - days);
  return d;
};
const within = (iso: string, days: number, now: Date) =>
  new Date(iso).getTime() >=
    daysAgo(
      days - 1,
      new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    ).getTime() && new Date(iso).getTime() <= now.getTime();
export function unitsSold(
  sales: Sale[],
  productId: string,
  days: number,
  now = new Date(),
) {
  return sales
    .filter((s) => within(s.date, days, now))
    .reduce(
      (sum, s) =>
        sum +
        s.lines
          .filter((l) => l.productId === productId)
          .reduce((n, l) => n + l.quantity, 0),
      0,
    );
}
export function activeProducts(w: Workspace) {
  return w.products.filter((p) => !p.archived);
}
export function lowStock(w: Workspace) {
  return activeProducts(w)
    .filter((p) => p.stock <= p.minStock)
    .sort((a, b) => a.stock / (a.minStock || 1) - b.stock / (b.minStock || 1));
}
export const revenue = (sales: Sale[], days?: number, now = new Date()) =>
  rupees(
    sales
      .filter((s) => days === undefined || within(s.date, days, now))
      .reduce((sum, s) => sum + paisa(s.total), 0),
  );
export const inventoryValue = (products: Product[]) =>
  rupees(
    products
      .filter((p) => !p.archived)
      .reduce((sum, p) => sum + paisa(p.purchasePrice) * p.stock, 0),
  );
export const balanceFor = (w: Workspace, customerId: string) =>
  rupees(
    w.credit
      .filter((x) => x.customerId === customerId)
      .reduce(
        (sum, x) => sum + (x.kind === "credit" ? 1 : -1) * paisa(x.amount),
        0,
      ),
  );
export const totalCredit = (w: Workspace) =>
  rupees(w.customers.reduce((sum, c) => sum + paisa(balanceFor(w, c.id)), 0));
export function salesSeries(sales: Sale[], days: number, now = new Date()) {
  return Array.from({ length: days }, (_, i) => {
    const d = daysAgo(days - 1 - i, now),
      key = dateKey(d);
    const matching = sales.filter((s) => dateKey(new Date(s.date)) === key);
    return {
      day: new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
      }).format(d),
      revenue: rupees(matching.reduce((n, s) => n + paisa(s.total), 0)),
      orders: matching.length,
    };
  });
}
export function topProducts(w: Workspace, days = 30, now = new Date()) {
  return activeProducts(w)
    .map((p) => ({
      product: p,
      units: unitsSold(w.sales, p.id, days, now),
      revenue: rupees(
        w.sales
          .filter((s) => within(s.date, days, now))
          .flatMap((s) => s.lines)
          .filter((l) => l.productId === p.id)
          .reduce((n, l) => n + l.quantity * paisa(l.unitPrice), 0),
      ),
    }))
    .sort(
      (a, b) =>
        b.units - a.units || a.product.name.localeCompare(b.product.name),
    );
}
export function demandRows(w: Workspace, now = new Date()) {
  return activeProducts(w)
    .map((product) => {
      const recent = unitsSold(w.sales, product.id, 7, now);
      const total14 = unitsSold(w.sales, product.id, 14, now);
      const prior = Math.max(0, total14 - recent);
      const total30 = unitsSold(w.sales, product.id, 30, now);
      const dailyRate = total30 / 30;
      const hasHistory = w.sales.some(
        (s) =>
          within(s.date, 30, now) &&
          s.lines.some((l) => l.productId === product.id),
      );
      const trend = (
        !hasHistory
          ? "Insufficient data"
          : prior === 0 && recent > 0
            ? "Rising"
            : recent > prior
              ? "Rising"
              : recent < prior
                ? "Falling"
                : "Steady"
      ) as "Rising" | "Falling" | "Steady" | "Insufficient data";
      const cover = dailyRate > 0 ? product.stock / dailyRate : null;
      return { product, recent, prior, dailyRate, cover, trend, hasHistory };
    })
    .sort((a, b) => {
      const aRisk = a.product.stock <= a.product.minStock ? 0 : 1,
        bRisk = b.product.stock <= b.product.minStock ? 0 : 1;
      return aRisk - bRisk || (a.cover ?? Infinity) - (b.cover ?? Infinity);
    });
}
export function buildSmartBuyPlan(
  w: Workspace,
  budget: number,
  coverageDays = 14,
  now = new Date(),
): PurchasePlan {
  if (!Number.isFinite(budget) || budget <= 0 || budget > 1e9)
    throw new Error("Enter a positive purchasing budget up to NPR 1 billion.");
  if (!Number.isInteger(coverageDays) || coverageDays < 1 || coverageDays > 90)
    throw new Error("Choose a coverage period between 1 and 90 days.");
  const limit = paisa(budget);
  let remaining = limit;
  const warnings: string[] = [];
  const candidates = demandRows(w, now)
    .filter((r) => r.product.stock >= 0)
    .map((r) => {
      // A minimum stock threshold is usable without history. Beyond it, don't fabricate demand.
      const target = Math.max(
        r.product.minStock,
        Math.ceil(r.dailyRate * coverageDays),
      );
      const need = Math.max(0, target - r.product.stock);
      const priority: PlanLine["priority"] =
        r.product.stock === 0 && need > 0
          ? "Critical"
          : r.product.stock <= r.product.minStock
            ? "High"
            : "Routine";
      const rank = priority === "Critical" ? 0 : priority === "High" ? 1 : 2;
      return { ...r, target, need, priority, rank };
    })
    .filter((r) => r.need > 0)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        (a.cover ?? Infinity) - (b.cover ?? Infinity) ||
        b.need - a.need ||
        a.product.name.localeCompare(b.product.name),
    );
  const lines: PlanLine[] = [];
  const missingHistory = activeProducts(w).filter(
    (p) =>
      !w.sales.some(
        (s) =>
          within(s.date, 30, now) && s.lines.some((l) => l.productId === p.id),
      ),
  ).length;
  if (missingHistory)
    warnings.push(
      missingHistory +
        " product" +
        (missingHistory === 1 ? " has" : "s have") +
        " no sales records in the last 30 days; only configured minimum stock is used for those items.",
    );
  const missingCosts = candidates.filter(
    (r) =>
      !Number.isFinite(r.product.purchasePrice) ||
      paisa(r.product.purchasePrice) <= 0,
  ).length;
  if (missingCosts)
    warnings.push(
      missingCosts +
        " candidate(s) skipped because a positive purchase price is missing.",
    );
  for (const r of candidates) {
    const cost = paisa(r.product.purchasePrice);
    if (cost <= 0 || !Number.isFinite(cost)) continue;
    const quantity = Math.min(r.need, Math.floor(remaining / cost));
    if (quantity <= 0) continue;
    const total = quantity * cost;
    remaining -= total;
    const reason = r.hasHistory
      ? `Stock ${r.product.stock}; average ${r.dailyRate.toFixed(1)} units/day over 30 days; target ${r.target} units for ${coverageDays}-day coverage.`
      : `Stock ${r.product.stock} is below the configured minimum of ${r.product.minStock}; no recent demand history.`;
    lines.push({
      product: r.product,
      quantity,
      unitCost: r.product.purchasePrice,
      cost: rupees(total),
      priority: r.priority,
      reason:
        reason +
        (quantity < r.need ? " Quantity limited by remaining budget." : ""),
      dailyRate: r.dailyRate,
      targetStock: r.target,
    });
  }
  if (!candidates.length)
    warnings.push(
      "No products currently fall below the selected target stock levels.",
    );
  else if (!lines.length)
    warnings.push(
      "The budget cannot cover one unit of any eligible item, or verified costs are missing.",
    );
  if (!w.sales.length)
    warnings.push(
      "No sales history is available; this plan relies only on configured stock thresholds.",
    );
  return {
    budget: rupees(limit),
    spent: rupees(limit - remaining),
    remaining: rupees(remaining),
    utilization: limit ? ((limit - remaining) / limit) * 100 : 0,
    coverageDays,
    lines,
    warnings,
  };
}
export function validateProduct(p: Product, all: Product[]): void {
  if (!p.name.trim() || !p.sku.trim() || !p.category.trim())
    throw new Error("Product name, SKU and category are required.");
  if (
    all.some(
      (x) =>
        x.id !== p.id &&
        x.sku.trim().toLowerCase() === p.sku.trim().toLowerCase(),
    )
  )
    throw new Error("This SKU is already in use.");
  if (
    !Number.isSafeInteger(p.stock) ||
    p.stock < 0 ||
    !Number.isSafeInteger(p.minStock) ||
    p.minStock < 0
  )
    throw new Error(
      "Stock and minimum level must be non-negative whole numbers.",
    );
  if (
    !Number.isFinite(p.purchasePrice) ||
    p.purchasePrice < 0 ||
    !Number.isFinite(p.sellingPrice) ||
    p.sellingPrice <= 0
  )
    throw new Error(
      "Purchase cost must be non-negative and selling price must be positive.",
    );
}
export function recordSale(
  w: Workspace,
  entries: { productId: string; quantity: number }[],
  payment: Sale["payment"],
  customerId?: string,
  date = new Date().toISOString(),
): Workspace {
  if (!entries.length) throw new Error("Add at least one product.");
  if (payment === "credit" && !w.customers.some((c) => c.id === customerId))
    throw new Error("Select a customer for a credit sale.");
  const quantities = new Map<string, number>();
  for (const e of entries) {
    if (!Number.isSafeInteger(e.quantity) || e.quantity <= 0)
      throw new Error("Quantities must be positive whole numbers.");
    quantities.set(
      e.productId,
      (quantities.get(e.productId) || 0) + e.quantity,
    );
  }
  const lines: SaleLine[] = [...quantities].map(([productId, quantity]) => {
    const p = w.products.find((x) => x.id === productId && !x.archived);
    if (!p) throw new Error("Product is not available.");
    if (quantity > p.stock)
      throw new Error(`${p.name}: only ${p.stock} units in stock.`);
    return { productId, name: p.name, quantity, unitPrice: p.sellingPrice };
  });
  const sale: Sale = {
    id: id(),
    date,
    lines,
    payment,
    customerId: payment === "credit" ? customerId : undefined,
    total: rupees(
      lines.reduce((n, l) => n + paisa(l.unitPrice) * l.quantity, 0),
    ),
  };
  const products = w.products.map((p) => ({
    ...p,
    stock: p.stock - (quantities.get(p.id) || 0),
  }));
  const movements = [
    ...lines.map((l) => ({
      id: id(),
      date,
      productId: l.productId,
      kind: "sale" as const,
      quantity: -l.quantity,
      note: "Sale " + sale.id.slice(0, 6).toUpperCase(),
    })),
    ...w.movements,
  ];
  const credit =
    payment === "credit"
      ? [
          {
            id: id(),
            date,
            customerId: customerId!,
            kind: "credit" as const,
            amount: sale.total,
            note: "Sale " + sale.id.slice(0, 6).toUpperCase(),
          },
          ...w.credit,
        ]
      : w.credit;
  return { ...w, products, sales: [sale, ...w.sales], movements, credit };
}
export function recordPurchase(
  w: Workspace,
  supplier: string,
  reference: string,
  lines: PurchaseLine[],
  date = new Date().toISOString(),
): Workspace {
  if (!supplier.trim() || !reference.trim())
    throw new Error("Supplier and invoice reference are required.");
  if (
    w.purchases.some(
      (p) =>
        p.supplier.toLowerCase() === supplier.trim().toLowerCase() &&
        p.reference.toLowerCase() === reference.trim().toLowerCase(),
    )
  )
    throw new Error("This supplier invoice reference is already recorded.");
  if (!lines.length) throw new Error("Add at least one invoice item.");
  const quantities = new Map<string, number>();
  const costs = new Map<string, number>();
  for (const l of lines) {
    if (!w.products.some((p) => p.id === l.productId && !p.archived))
      throw new Error("Select an existing active product.");
    if (
      !Number.isSafeInteger(l.quantity) ||
      l.quantity <= 0 ||
      !Number.isFinite(l.unitCost) ||
      l.unitCost <= 0
    )
      throw new Error("Quantity and unit cost must be positive.");
    quantities.set(
      l.productId,
      (quantities.get(l.productId) || 0) + l.quantity,
    );
    costs.set(l.productId, l.unitCost);
  }
  const purchase = {
    id: id(),
    date,
    supplier: supplier.trim(),
    reference: reference.trim(),
    lines,
    total: rupees(
      lines.reduce((n, l) => n + paisa(l.unitCost) * l.quantity, 0),
    ),
  };
  const products = w.products.map((p) =>
    quantities.has(p.id)
      ? {
          ...p,
          stock: p.stock + quantities.get(p.id)!,
          purchasePrice: costs.get(p.id)!,
        }
      : p,
  );
  const movements = [
    ...lines.map((l) => ({
      id: id(),
      date,
      productId: l.productId,
      kind: "purchase" as const,
      quantity: l.quantity,
      note: reference,
    })),
    ...w.movements,
  ];
  return { ...w, products, purchases: [purchase, ...w.purchases], movements };
}
export function addCreditEntry(
  w: Workspace,
  customerId: string,
  kind: CreditEntry["kind"],
  amount: number,
  note: string,
): Workspace {
  if (!w.customers.some((c) => c.id === customerId))
    throw new Error("Select a customer.");
  if (!Number.isFinite(amount) || paisa(amount) <= 0)
    throw new Error("Enter a positive amount.");
  if (kind === "payment" && paisa(amount) > paisa(balanceFor(w, customerId)))
    throw new Error("Payment cannot exceed the current outstanding balance.");
  return {
    ...w,
    credit: [
      {
        id: id(),
        date: new Date().toISOString(),
        customerId,
        kind,
        amount: rupees(paisa(amount)),
        note: note.trim() || kind,
      },
      ...w.credit,
    ],
  };
}
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const encode = (v: string | number) => {
    let s = String(v);
    if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const blob = new Blob([rows.map((r) => r.map(encode).join(",")).join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
