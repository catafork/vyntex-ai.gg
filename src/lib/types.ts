export type Currency = "NPR";
export type Language = "en" | "ne" | "roman";
export type Product = {
  id: string;
  name: string;
  sku: string;
  category: string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  minStock: number;
  archived?: boolean;
  warehouseStock?: number;
};
export type SaleLine = {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
};
export type Sale = {
  id: string;
  date: string;
  lines: SaleLine[];
  payment: "cash" | "digital" | "credit";
  customerId?: string;
  total: number;
};
export type StockMovement = {
  id: string;
  date: string;
  productId: string;
  kind: "purchase" | "sale" | "adjustment";
  quantity: number;
  note: string;
};
export type Customer = {
  id: string;
  name: string;
  phone: string;
  note: string;
};
export type CreditEntry = {
  id: string;
  date: string;
  customerId: string;
  kind: "credit" | "payment";
  amount: number;
  note: string;
};
export type PurchaseLine = {
  productId: string;
  quantity: number;
  unitCost: number;
};
export type Purchase = {
  id: string;
  date: string;
  supplier: string;
  reference: string;
  lines: PurchaseLine[];
  total: number;
};
export type Shop = {
  name: string;
  owner: string;
  language: Language;
  currency: Currency;
};
export type Workspace = {
  version: 1;
  shop: Shop;
  products: Product[];
  sales: Sale[];
  purchases: Purchase[];
  movements: StockMovement[];
  customers: Customer[];
  credit: CreditEntry[];
  fixture: boolean;
};
export type PlanLine = {
  product: Product;
  quantity: number;
  unitCost: number;
  cost: number;
  priority: "Critical" | "High" | "Routine";
  reason: string;
  dailyRate: number;
  targetStock: number;
};
export type PurchasePlan = {
  budget: number;
  spent: number;
  remaining: number;
  utilization: number;
  coverageDays: number;
  lines: PlanLine[];
  warnings: string[];
};
