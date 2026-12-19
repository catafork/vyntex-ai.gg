import ShopToday from "../components/ShopToday";
import DayBook from "../components/DayBook";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  CircleDollarSign,
  Clock3,
  Package,
  Plus,
  ReceiptText,
  ScanLine,
  Sparkles,
  WalletCards,
  AlertTriangle,
  ShoppingBag,
  Zap,
  ChevronRight,
  CalendarDays,
  Gauge,
  TrendingUp,
  CircleCheck,
} from "lucide-react";
import { motion } from "framer-motion";
import { useWorkspace } from "../lib/store";
import {
  activeProducts,
  balanceFor,
  fmtDate,
  inventoryValue,
  lowStock,
  npr,
  revenue,
  salesSeries,
  totalCredit,
  buildSmartBuyPlan,
  shortNpr,
} from "../lib/domain";
import { translate } from "../lib/i18n";
import {
  Badge,
  Empty,
  Panel,
  PanelHeading,
  StatCard,
  PageHeading,
  Notice,
} from "../components/ui";
import { RevenueChart, CategoryDonut } from "../components/Charts";
export default function Dashboard() {
  const { workspace: w } = useWorkspace();
  const [range, setRange] = useState(7);
  const low = lowStock(w);
  const products = activeProducts(w);
  const series = salesSeries(w.sales, range);
  const rev = revenue(w.sales, range);
  const example = useMemo(() => buildSmartBuyPlan(w, 10000, 14), [w]);
  const categories = Object.entries(
    products.reduce<Record<string, number>>(
      (m, p) => ({
        ...m,
        [p.category]: (m[p.category] || 0) + p.stock * p.purchasePrice,
      }),
      {},
    ),
  )
    .map(([name, value]) => ({ name, value }))
    .filter((x) => x.value > 0)
    .sort((a, b) => b.value - a.value);
  const now = new Date();
  const datestr = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return (
    <div className="dashboard">
      <PageHeading
        eyebrow="BUSINESS OVERVIEW"
        title={
          translate("welcome", w.shop.language) +
          (w.shop.owner === "Shop owner" ? "!" : ", " + w.shop.owner + ".")
        }
        subtitle={
          datestr + " · Here’s what is happening at " + w.shop.name + "."
        }
        actions={
          <>
            <DayBook />
            <Link className="btn btn-secondary" to="/app/invoices">
              <ScanLine size={17} /> Review invoice
            </Link>
            <Link className="btn btn-primary" to="/app/sales?new=1">
              <Plus size={18} /> New sale
            </Link>
          </>
        }
      />
      <ShopToday key={w.shop.name} />
      <motion.section
        className="dashboard-hero"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
      >
        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />
        <div className="hero-orbit orbit-three" />
        <div className="dash-hero-copy">
          <div className="hero-feature-label">
            <Sparkles size={16} /> SMARTBUY AI
          </div>
          <h2>
            {low.length
              ? low.length +
                " low-stock " +
                (low.length === 1 ? "item." : "items.")
              : "Stock looks good."}
            <br />
            <span>Plan your next restock.</span>
          </h2>
          <p>
            {low.length
              ? "Check " +
                low
                  .slice(0, 2)
                  .map((p) => p.name)
                  .join(" and ") +
                " first. Set a budget to see suggested quantities."
              : "Use your recent sales and purchase costs to plan the next delivery."}
          </p>
          <Link className="btn btn-hero" to="/app/smartbuy">
            Build a purchase plan <ArrowRight size={18} />
          </Link>
        </div>
        <div className="smartbuy-preview">
          <div className="preview-top">
            <div className="preview-icon">
              <Sparkles size={19} />
            </div>
            <div>
              <strong>Purchase planner</strong>
              <small>Example · NPR 10,000 budget</small>
            </div>
            <span className="preview-pill">LOCAL DATA</span>
          </div>
          <div className="preview-cost">
            <span>Calculated allocation</span>
            <strong>{npr(example.spent)}</strong>
          </div>
          <div className="budget-progress">
            <i style={{ width: example.utilization + "%" }} />
          </div>
          <div className="preview-summary">
            <span>{example.lines.length} recommended items</span>
            <span>{Math.round(example.utilization)}% utilized</span>
          </div>
          <div className="preview-bottom">
            <span>
              <CircleCheck size={15} /> {npr(example.remaining)} remaining
            </span>
            <Link to="/app/smartbuy" aria-label="Open SmartBuy">
              <ArrowUpRight size={18} />
            </Link>
          </div>
        </div>
      </motion.section>
      <div className="stats-grid">
        <StatCard
          label="Revenue today"
          value={npr(revenue(w.sales, 1))}
          detail="Recorded sales today"
          icon={<CircleDollarSign size={20} />}
          tone="blue"
        />
        <StatCard
          label="Inventory value"
          value={npr(inventoryValue(products))}
          detail={products.length + " active products at purchase cost"}
          icon={<Boxes size={20} />}
          tone="violet"
        />
        <StatCard
          label="Low stock"
          value={String(low.length)}
          suffix=" items"
          detail="At or below minimum stock"
          icon={<AlertTriangle size={20} />}
          tone="amber"
        />
        <StatCard
          label="Udhaaro balance"
          value={npr(totalCredit(w))}
          detail={w.customers.length + " customer records"}
          icon={<WalletCards size={20} />}
          tone="green"
        />
      </div>
      <div className="dashboard-grid">
        <Panel className="revenue-panel">
          <PanelHeading
            title="Revenue overview"
            subtitle="Sales recorded in your workspace"
            action={
              <div className="segmented">
                {[7, 14, 30].map((d) => (
                  <button
                    className={range === d ? "selected" : ""}
                    key={d}
                    onClick={() => setRange(d)}
                  >
                    {d}D
                  </button>
                ))}
              </div>
            }
          />
          <div className="chart-total">
            <strong>{npr(rev)}</strong>
            <span>Last {range} days</span>
          </div>
          <RevenueChart data={series} />
          <div className="chart-footer">
            <span>
              <i className="legend-line" /> Revenue (NPR)
            </span>
            <Link className="text-link" to="/app/analytics">
              View analytics <ChevronRight size={16} />
            </Link>
          </div>
        </Panel>
        <Panel className="inventory-mix">
          <PanelHeading
            title="Inventory mix"
            subtitle="Purchase value by category"
          />
          {categories.length ? (
            <CategoryDonut data={categories} />
          ) : (
            <Empty
              title="No inventory yet"
              description="Add products and stock to see your category mix."
              action={
                <Link className="btn btn-secondary" to="/app/inventory">
                  Add products
                </Link>
              }
            />
          )}
          <Link className="text-link mix-link" to="/app/inventory">
            Manage inventory <ChevronRight size={16} />
          </Link>
        </Panel>
      </div>
      <div className="dashboard-grid lower-grid">
        <Panel>
          <PanelHeading
            title="Low-stock priorities"
            subtitle="Products at or below their minimum threshold"
            action={
              <Link className="text-link" to="/app/inventory">
                All inventory <ChevronRight size={15} />
              </Link>
            }
          />
          {low.length ? (
            <div className="priority-list">
              {low.slice(0, 5).map((p) => (
                <div className="priority-row" key={p.id}>
                  <div className="item-icon">
                    <Package size={19} />
                  </div>
                  <div className="priority-name">
                    <strong>{p.name}</strong>
                    <small>
                      {p.category} · {p.sku}
                    </small>
                  </div>
                  <div className="stock-meter">
                    <div>
                      <span
                        style={{
                          width:
                            Math.min(
                              100,
                              (p.stock / Math.max(p.minStock, 1)) * 100,
                            ) + "%",
                          background: p.stock === 0 ? "#f76c83" : "#f0b468",
                        }}
                      />
                    </div>
                    <small>
                      {p.stock} / {p.minStock} min.
                    </small>
                  </div>
                  <Badge tone={p.stock === 0 ? "red" : "amber"}>
                    {p.stock === 0 ? "Out of stock" : "Low stock"}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="Stock levels look good"
              description="No active products currently need a minimum-stock alert."
              icon={<CircleCheck size={28} />}
            />
          )}
        </Panel>
        <Panel>
          <PanelHeading
            title="Recent sales"
            subtitle="Latest recorded transactions"
            action={
              <Link className="text-link" to="/app/sales">
                All sales <ChevronRight size={15} />
              </Link>
            }
          />
          {w.sales.length ? (
            <div className="transaction-list">
              {w.sales.slice(0, 5).map((s) => (
                <div className="transaction-row" key={s.id}>
                  <div className="item-icon sale-icon">
                    <ReceiptText size={17} />
                  </div>
                  <div>
                    <strong>Sale #{s.id.slice(-6).toUpperCase()}</strong>
                    <small>
                      {fmtDate(s.date)} ·{" "}
                      {s.lines.reduce((n, l) => n + l.quantity, 0)} units
                    </small>
                  </div>
                  <div className="transaction-price">
                    <strong>{npr(s.total)}</strong>
                    <small>{s.payment}</small>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No recorded sales"
              description="Record your first sale to start tracking performance."
              action={
                <Link className="btn btn-primary" to="/app/sales?new=1">
                  Record sale
                </Link>
              }
            />
          )}
        </Panel>
      </div>
      {w.fixture && (
        <Notice>
          Sample data is fictional and clearly labeled. Add, sell and purchase
          items to see the demo metrics update from the resulting records.
        </Notice>
      )}
    </div>
  );
}
