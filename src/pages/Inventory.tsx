import { LocalText } from "../lib/ne";
import LiveAnalytics from "../components/LiveAnalytics";
import { Link } from "react-router-dom";
import { useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Download,
  Pencil,
  Archive,
  RotateCcw,
  Trash2,
  Package,
  Layers,
  AlertTriangle,
  Boxes,
  History,
  ChevronDown,
  X,
  CheckCircle2,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import type { Product } from "../lib/types";
import {
  activeProducts,
  fmtDate,
  id,
  inventoryValue,
  lowStock,
  npr,
  validateProduct,
  downloadCsv,
} from "../lib/domain";
import {
  PageHeading,
  Panel,
  PanelHeading,
  Button,
  Badge,
  Field,
  Input,
  Select,
  Modal,
  Empty,
  SearchInput,
  StatCard,
  Notice,
} from "../components/ui";
import { useLocation } from "react-router-dom";
const categoriesDefault = [
  "Staples",
  "Instant food",
  "Dairy",
  "Beverages",
  "Household",
  "Personal care",
  "Other",
];
const blank = () => ({
  id: id(),
  name: "",
  sku: "",
  category: "Staples",
  purchasePrice: 0,
  sellingPrice: 0,
  stock: 0,
  minStock: 0,
});
export default function Inventory() {
  const { workspace: w, update, notify } = useWorkspace();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  useEffect(() => {
    setQ(params.get("q") || "");
    setCat("all");
    setStatus("active");
  }, [params]);
  const [cat, setCat] = useState("all");
  const [status, setStatus] = useState("active");
  const [editor, setEditor] = useState<Product | null>(null);
  const [editing, setEditing] = useState(false);
  const [viewHistory, setViewHistory] = useState(false);
  const [confirm, setConfirm] = useState<Product | null>(null);
  const loc = useLocation();
  const productsMode = loc.pathname.endsWith("/products");
  const cats = [
    ...new Set([...categoriesDefault, ...w.products.map((p) => p.category)]),
  ];
  const rows = useMemo(
    () =>
      w.products.filter(
        (p) =>
          (status === "archived" ? p.archived : !p.archived) &&
          (status !== "low" || p.stock <= p.minStock) &&
          (cat === "all" || p.category === cat) &&
          [p.name, p.sku, p.category]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [w.products, q, cat, status],
  );
  const active = activeProducts(w);
  const low = lowStock(w);
  function openAdd() {
    setEditing(false);
    setEditor(blank());
  }
  function openEdit(p: Product) {
    setEditing(true);
    setEditor({ ...p });
  }
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    const p = {
      ...editor,
      name: editor.name.trim(),
      sku: editor.sku.trim().toUpperCase(),
      category: editor.category.trim(),
    };
    if (
      update((old) => {
        validateProduct(p, old.products);
        const prev = old.products.find((x) => x.id === p.id);
        const diff = p.stock - (prev?.stock || 0);
        return {
          ...old,
          products: prev
            ? old.products.map((x) => (x.id === p.id ? p : x))
            : [p, ...old.products],
          movements: diff
            ? [
                {
                  id: id(),
                  date: new Date().toISOString(),
                  productId: p.id,
                  quantity: diff,
                  kind: "adjustment" as const,
                  note: prev ? "Manual stock adjustment" : "Opening stock",
                },
                ...old.movements,
              ]
            : old.movements,
        };
      })
    ) {
      notify(editing ? "Product updated." : "Product added.");
      setEditor(null);
    }
  }
  function remove(p: Product) {
    if (
      update((old) => {
        const referenced =
          old.sales.some((s) => s.lines.some((l) => l.productId === p.id)) ||
          old.movements.some((m) => m.productId === p.id) ||
          old.purchases.some((x) => x.lines.some((l) => l.productId === p.id));
        if (referenced)
          return {
            ...old,
            products: old.products.map((x) =>
              x.id === p.id ? { ...x, archived: true } : x,
            ),
          };
        return { ...old, products: old.products.filter((x) => x.id !== p.id) };
      })
    ) {
      notify("Product removed from active inventory.");
      setConfirm(null);
    }
  }
  const change = (key: keyof Product, value: string | number) =>
    setEditor((p) => (p ? { ...p, [key]: value } : p));
  return (
    <>
      <div className="catalog-banner"><div><strong>Inventory onboarding</strong><p>Register products from a reusable catalog or import existing CSV records.</p></div><Link to="/app/catalog">Open product onboarding →</Link></div>
      <PageHeading
        eyebrow="SHOP OPERATIONS"
        title={productsMode ? "Product catalog" : "Inventory management"}
        subtitle={
          productsMode
            ? "Manage product codes, categories and prices."
            : "Track stock levels, product costs and movements from one place."
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={17} />}
              onClick={() =>
                downloadCsv("vyntex-inventory.csv", [
                  [
                    "SKU",
                    "Name",
                    "Category",
                    "Purchase price NPR",
                    "Selling price NPR",
                    "Stock",
                    "Minimum",
                    "Status",
                  ],
                  ...rows.map((p) => [
                    p.sku,
                    p.name,
                    p.category,
                    p.purchasePrice,
                    p.sellingPrice,
                    p.stock,
                    p.minStock,
                    p.archived ? "Archived" : "Active",
                  ]),
                ])
              }
            >
              Export
            </Button>
            <Button icon={<Plus size={18} />} onClick={openAdd}>
              Add product
            </Button>
          </>
        }
      />
      <div className="stats-grid stats-three">
        <StatCard
          label="Active products"
          value={String(active.length)}
          detail="Distinct product codes"
          icon={<Package size={19} />}
        />
        <StatCard
          label="Inventory value"
          value={npr(inventoryValue(active))}
          detail="At recorded purchase cost"
          icon={<Boxes size={19} />}
          tone="violet"
        />
        <StatCard
          label="Low-stock alerts"
          value={String(low.length)}
          detail="At or below minimum stock"
          icon={<AlertTriangle size={19} />}
          tone="amber"
        />
      </div>
      <LiveAnalytics mode="products" />
      <Panel>
        <PanelHeading
          title={productsMode ? "Products" : "Stock overview"}
          subtitle={
            rows.length + " matching product" + (rows.length !== 1 ? "s" : "")
          }
          action={
            <Button
              variant="ghost"
              onClick={() => setViewHistory(!viewHistory)}
              icon={<History size={16} />}
            >
              {viewHistory ? "Hide history" : "Stock movements"}
            </Button>
          }
        />
        <div className="table-toolbar">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Search products, SKU…"
          />
          <Select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label="Filter category"
          >
            <option value="all"><LocalText text='All categories'/></option>
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter stock status"
          >
            <option value="active"><LocalText text='Active products'/></option>
            <option value="low"><LocalText text='Low stock'/></option>
            <option value="archived">Archived</option>
          </Select>
        </div>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th><LocalText text='Product'/></th>
                  <th>SKU</th>
                  <th><LocalText text='Category'/></th>
                  <th className="numeric">Buy price</th>
                  <th className="numeric">Sell price</th>
                  <th className="numeric"><LocalText text='Stock'/></th>
                  <th><LocalText text='Status'/></th>
                  <th className="align-right"><LocalText text='Actions'/></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="table-product">
                        <div className="item-icon">
                          <Package size={17} />
                        </div>
                        <div>
                          <strong>{p.name}</strong>
                          <small>Min. {p.minStock} units</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="sku">{p.sku}</span>
                    </td>
                    <td>{p.category}</td>
                    <td className="numeric">{npr(p.purchasePrice)}</td>
                    <td className="numeric">{npr(p.sellingPrice)}</td>
                    <td className="numeric">
                      <strong>{p.stock}</strong>
                    </td>
                    <td>
                      <Badge
                        tone={
                          p.archived
                            ? "neutral"
                            : p.stock === 0
                              ? "red"
                              : p.stock <= p.minStock
                                ? "amber"
                                : "green"
                        }
                      >
                        {p.archived
                          ? "Archived"
                          : p.stock === 0
                            ? "Out of stock"
                            : p.stock <= p.minStock
                              ? "Low stock"
                              : "In stock"}
                      </Badge>
                    </td>
                    <td>
                      <div className="table-actions">
                        {p.archived ? (
                          <button
                            className="icon-btn"
                            aria-label={"Restore " + p.name}
                            title="Restore"
                            onClick={() => {
                              update((o) => ({
                                ...o,
                                products: o.products.map((x) =>
                                  x.id === p.id ? { ...x, archived: false } : x,
                                ),
                              }));
                              notify("Product restored.");
                            }}
                          >
                            <RotateCcw size={16} />
                          </button>
                        ) : (
                          <>
                            <button
                              className="icon-btn"
                              title="Edit"
                              aria-label={"Edit " + p.name}
                              onClick={() => openEdit(p)}
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              className="icon-btn danger-icon"
                              title="Remove or archive"
                              aria-label={"Remove " + p.name}
                              onClick={() => setConfirm(p)}
                            >
                              <Archive size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No matching products"
            description="Adjust your filters or add a new product."
            action={
              <Button onClick={openAdd} icon={<Plus size={17} />}>
                Add product
              </Button>
            }
          />
        )}
      </Panel>
      {viewHistory && (
        <Panel>
          <PanelHeading
            title="Stock movement history"
            subtitle="Purchases, sales and manual stock adjustments recorded in this demo."
            action={
              <Button
                variant="ghost"
                onClick={() => setViewHistory(false)}
                icon={<X size={16} />}
              >
                Close
              </Button>
            }
          />
          {w.movements.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th><LocalText text='Date'/></th>
                    <th><LocalText text='Product'/></th>
                    <th>Movement</th>
                    <th><LocalText text='Quantity'/></th>
                    <th>Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {w.movements.slice(0, 100).map((m) => (
                    <tr key={m.id}>
                      <td>{fmtDate(m.date)}</td>
                      <td>
                        {w.products.find((p) => p.id === m.productId)?.name ||
                          "Archived product"}
                      </td>
                      <td>
                        <Badge
                          tone={
                            m.kind === "sale"
                              ? "blue"
                              : m.kind === "purchase"
                                ? "green"
                                : "amber"
                          }
                        >
                          {m.kind}
                        </Badge>
                      </td>
                      <td
                        className={m.quantity > 0 ? "text-green" : "text-red"}
                      >
                        {m.quantity > 0 ? "+" : ""}
                        {m.quantity}
                      </td>
                      <td>{m.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty
              title="No new movements"
              description="Movement history starts when you add stock, record a sale or save a purchase."
            />
          )}
        </Panel>
      )}
      {editor && (
        <Modal
          title={editing ? "Edit product" : "Add a product"}
          subtitle="Changes update your local demo workspace."
          onClose={() => setEditor(null)}
          wide
        >
          <form className="stack" onSubmit={save}>
            <div className="form-grid">
              <Field label="Product name">
                <Input
                  required
                  value={editor.name}
                  onChange={(e) => change("name", e.target.value)}
                  placeholder="e.g. Rice 5kg"
                  maxLength={100}
                />
              </Field>
              <Field label="SKU / product code">
                <Input
                  required
                  value={editor.sku}
                  onChange={(e) => change("sku", e.target.value)}
                  placeholder="e.g. RICE-005"
                  maxLength={50}
                />
              </Field>
              <Field label="Category">
                <Input
                  required
                  list="category-options"
                  value={editor.category}
                  onChange={(e) => change("category", e.target.value)}
                  placeholder="Category"
                />
                <datalist id="category-options">
                  {cats.map((c) => (
                    <option value={c} key={c} />
                  ))}
                </datalist>
              </Field>
              <Field
                label="Purchase price (NPR)"
                hint="Set a verified cost to enable SmartBuy."
              >
                <Input
                  required
                  type="number"
                  min="0"
                  step=".01"
                  value={editor.purchasePrice}
                  onChange={(e) =>
                    change("purchasePrice", Number(e.target.value))
                  }
                />
              </Field>
              <Field label="Selling price (NPR)">
                <Input
                  required
                  type="number"
                  min=".01"
                  step=".01"
                  value={editor.sellingPrice}
                  onChange={(e) =>
                    change("sellingPrice", Number(e.target.value))
                  }
                />
              </Field>
              <Field label="Stock quantity">
                <Input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={editor.stock}
                  onChange={(e) => change("stock", Number(e.target.value))}
                />
              </Field>
              <Field
                label="Minimum stock level"
                hint="Used for low-stock alerts."
              >
                <Input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={editor.minStock}
                  onChange={(e) => change("minStock", Number(e.target.value))}
                />
              </Field>
            </div>
            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditor(null)}
              >
                Cancel
              </Button>
              <Button type="submit" icon={<CheckCircle2 size={17} />}>
                {editing ? "Save changes" : "Add product"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {confirm && (
        <Modal
          title={"Remove " + confirm.name + "?"}
          subtitle="Products referenced by sales or stock movements are archived to preserve history. Unused products are deleted."
          onClose={() => setConfirm(null)}
        >
          <Notice tone="warning">
            This product will no longer appear in the active sales or purchase
            planner.
          </Notice>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              icon={<Archive size={17} />}
              onClick={() => remove(confirm)}
            >
              Remove product
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
