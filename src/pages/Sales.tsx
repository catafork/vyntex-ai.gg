import { LocalText } from "../lib/ne";
import LiveAnalytics from "../components/LiveAnalytics";
import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Plus,
  ReceiptText,
  ShoppingCart,
  Trash2,
  CheckCircle2,
  Download,
  Wallet,
  Banknote,
  Smartphone,
  Eye,
  ChevronDown,
  Package,
  CalendarDays,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import {
  activeProducts,
  dateKey,
  fmtDate,
  npr,
  paisa,
  recordSale,
  revenue,
  rupees,
  downloadCsv,
} from "../lib/domain";
import type { Sale } from "../lib/types";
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
type CartLine = { productId: string; quantity: number };
export default function Sales() {
  const { workspace: w, update, notify } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(searchParams.get("new") === "1");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [selected, setSelected] = useState("");
  const [qty, setQty] = useState(1);
  const [payment, setPayment] = useState<Sale["payment"]>("cash");
  const [customer, setCustomer] = useState("");
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("all");
  const [detail, setDetail] = useState<Sale | null>(null);
  const products = activeProducts(w).filter((p) => p.stock > 0);
  useEffect(() => {
    if (searchParams.get("new") === "1") setOpen(true);
  }, [searchParams]);
  function close() {
    setOpen(false);
    setSearchParams({});
    setCart([]);
    setSelected("");
    setQty(1);
    setCustomer("");
    setPayment("cash");
  }
  function add() {
    const p = products.find((x) => x.id === selected);
    if (!p) {
      notify("Select a product.", "error");
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      notify("Enter a positive whole quantity.", "error");
      return;
    }
    const old = cart.find((x) => x.productId === selected)?.quantity || 0;
    if (old + qty > p.stock) {
      notify("Not enough stock. Available: " + p.stock, "error");
      return;
    }
    setCart((c) =>
      old
        ? c.map((x) =>
            x.productId === selected ? { ...x, quantity: x.quantity + qty } : x,
          )
        : [...c, { productId: selected, quantity: qty }],
    );
    setQty(1);
    setSelected("");
  }
  const total = rupees(
    cart.reduce(
      (a, c) =>
        a +
        paisa(w.products.find((p) => p.id === c.productId)?.sellingPrice || 0) *
          c.quantity,
      0,
    ),
  );
  const rows = useMemo(
    () =>
      w.sales.filter(
        (s) =>
          (method === "all" || s.payment === method) &&
          [
            s.id,
            ...s.lines.map((l) => l.name),
            w.customers.find((c) => c.id === s.customerId)?.name || "",
          ]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase()),
      ),
    [w.sales, w.customers, q, method],
  );
  const today = w.sales.filter(
    (s) => dateKey(new Date(s.date)) === dateKey(new Date()),
  ).length;
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (update((old) => recordSale(old, cart, payment, customer))) {
      notify("Sale recorded. Inventory and revenue updated.");
      close();
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="SHOP OPERATIONS"
        title="Sales & transactions"
        subtitle="Record multi-product sales and keep stock and revenue in sync."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={17} />}
              onClick={() =>
                downloadCsv("vyntex-sales.csv", [
                  [
                    "Sale ID",
                    "Date",
                    "Products",
                    "Units",
                    "Payment",
                    "Total NPR",
                  ],
                  ...rows.map((s) => [
                    s.id,
                    s.date,
                    s.lines.map((l) => l.name).join("; "),
                    s.lines.reduce((n, l) => n + l.quantity, 0),
                    s.payment,
                    s.total,
                  ]),
                ])
              }
            >
              Export
            </Button>
            <Button icon={<Plus size={18} />} onClick={() => setOpen(true)}>
              New sale
            </Button>
          </>
        }
      />
      <div className="stats-grid stats-three">
        <StatCard
          label="Today’s revenue"
          value={npr(revenue(w.sales, 1))}
          detail="Total recorded today"
          icon={<Wallet size={19} />}
        />
        <StatCard
          label="Transactions today"
          value={String(today)}
          detail="Recorded sales"
          icon={<ReceiptText size={19} />}
          tone="violet"
        />
        <StatCard
          label="Last 30 days"
          value={npr(revenue(w.sales, 30))}
          detail="Recorded revenue"
          icon={<CalendarDays size={19} />}
          tone="green"
        />
      </div>
      <LiveAnalytics mode="sales" />
      <Panel>
        <PanelHeading
          title="Transaction history"
          subtitle={rows.length + " matching sales"}
          action={<Badge tone="blue">Local records</Badge>}
        />
        <div className="table-toolbar">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Search sale or product…"
          />
          <Select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            aria-label="Payment filter"
          >
            <option value="all">All payment methods</option>
            <option value="cash"><LocalText text='Cash'/></option>
            <option value="digital"><LocalText text='Digital'/></option>
            <option value="credit">Credit / Udhaaro</option>
          </Select>
        </div>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th><LocalText text='Date'/></th>
                  <th><LocalText text='Products'/></th>
                  <th>Payment</th>
                  <th><LocalText text='Customer'/></th>
                  <th className="numeric"><LocalText text='Total'/></th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="table-product">
                        <div className="item-icon sale-icon">
                          <ReceiptText size={17} />
                        </div>
                        <strong>#{s.id.slice(-8).toUpperCase()}</strong>
                      </div>
                    </td>
                    <td>{fmtDate(s.date)}</td>
                    <td>
                      <strong>
                        {s.lines.length} item{s.lines.length !== 1 ? "s" : ""}
                      </strong>
                      <small className="table-small">
                        {s.lines.reduce((n, l) => n + l.quantity, 0)} units
                      </small>
                    </td>
                    <td>
                      <Badge
                        tone={
                          s.payment === "credit"
                            ? "amber"
                            : s.payment === "digital"
                              ? "blue"
                              : "green"
                        }
                      >
                        {s.payment === "credit" ? "Udhaaro" : s.payment}
                      </Badge>
                    </td>
                    <td>
                      {w.customers.find((c) => c.id === s.customerId)?.name ||
                        "Walk-in"}
                    </td>
                    <td className="numeric">
                      <strong>{npr(s.total)}</strong>
                    </td>
                    <td>
                      <button
                        className="icon-btn"
                        title="View details"
                        aria-label={"View sale " + s.id}
                        onClick={() => setDetail(s)}
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No sales found"
            description="Record a new sale or adjust your filters."
            action={
              <Button icon={<Plus size={17} />} onClick={() => setOpen(true)}>
                Record a sale
              </Button>
            }
          />
        )}
      </Panel>
      {open && (
        <Modal
          wide
          title="Record a new sale"
          subtitle="Stock and revenue update only after you confirm the sale."
          onClose={close}
        >
          <form className="stack" onSubmit={submit}>
            {products.length ? (
              <div className="sale-add-row">
                <Field label="Product">
                  <Select
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                  >
                    <option value="">Choose product</option>
                    {products.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name} · {p.stock} left · {npr(p.sellingPrice)}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Qty">
                  <Input
                    type="number"
                    min="1"
                    step="1"
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                  />
                </Field>
                <Button
                  type="button"
                  variant="secondary"
                  icon={<Plus size={17} />}
                  onClick={add}
                >
                  Add item
                </Button>
              </div>
            ) : (
              <Notice tone="warning">
                No in-stock products.{" "}
                <Link to="/app/inventory" onClick={close}>
                  Add inventory first.
                </Link>
              </Notice>
            )}
            {cart.length ? (
              <div className="cart-lines">
                {cart.map((c) => {
                  const p = w.products.find((x) => x.id === c.productId);
                  return (
                    <div key={c.productId} className="cart-line">
                      <div>
                        <strong>{p?.name || "Product"}</strong>
                        <small>
                          {npr(p?.sellingPrice || 0)} × {c.quantity}
                        </small>
                      </div>
                      <Input
                        aria-label={"Quantity " + p?.name}
                        type="number"
                        min="1"
                        max={p?.stock}
                        step="1"
                        value={c.quantity}
                        onChange={(e) =>
                          setCart((x) =>
                            x.map((l) =>
                              l.productId === c.productId
                                ? { ...l, quantity: Number(e.target.value) }
                                : l,
                            ),
                          )
                        }
                      />
                      <strong>
                        {npr((p?.sellingPrice || 0) * c.quantity)}
                      </strong>
                      <button
                        type="button"
                        aria-label="Remove item"
                        className="icon-btn danger-icon"
                        onClick={() =>
                          setCart((x) =>
                            x.filter((l) => l.productId !== c.productId),
                          )
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="cart-empty">
                <ShoppingCart size={25} />
                <span>Your sale is empty. Add products above.</span>
              </div>
            )}
            <div className="form-grid">
              <Field label="Payment method">
                <Select
                  value={payment}
                  onChange={(e) =>
                    setPayment(e.target.value as Sale["payment"])
                  }
                >
                  <option value="cash"><LocalText text='Cash'/></option>
                  <option value="digital">Digital payment</option>
                  <option value="credit">Credit / Udhaaro</option>
                </Select>
              </Field>
              {payment === "credit" && (
                <Field label="Customer">
                  <Select
                    required
                    value={customer}
                    onChange={(e) => setCustomer(e.target.value)}
                  >
                    <option value="">Select a customer</option>
                    {w.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                  {!w.customers.length && (
                    <small>Add a customer before recording credit.</small>
                  )}
                </Field>
              )}
            </div>
            <div className="sale-total">
              <span>Total sale amount</span>
              <strong>{npr(total, 2)}</strong>
            </div>
            <div className="modal-actions">
              <Button type="button" variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!cart.length}
                icon={<CheckCircle2 size={18} />}
              >
                Confirm sale
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {detail && (
        <Modal
          title={"Sale #" + detail.id.slice(-8).toUpperCase()}
          subtitle={fmtDate(detail.date) + " · " + detail.payment}
          onClose={() => setDetail(null)}
        >
          <div className="detail-list">
            {detail.lines.map((l, i) => (
              <div key={i}>
                <span>
                  {l.name}
                  <small>
                    {l.quantity} × {npr(l.unitPrice)}
                  </small>
                </span>
                <strong>{npr(l.quantity * l.unitPrice)}</strong>
              </div>
            ))}
          </div>
          <div className="sale-total">
            <span><LocalText text='Total'/></span>
            <strong>{npr(detail.total, 2)}</strong>
          </div>
          <div className="modal-actions">
            <Button onClick={() => setDetail(null)}>Done</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
