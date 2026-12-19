import { LocalText } from "../lib/ne";
import RetailAnalytics from "../components/RetailAnalytics";
import { useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Download,
  TrendingUp,
  ShoppingBag,
  Wallet,
  Boxes,
  Target,
} from "lucide-react";
import {
  PageHeading,
  Panel,
  PanelHeading,
  Button,
  Notice,
  StatCard,
  SearchInput,
  Badge,
  Empty,
  Select,
} from "../components/ui";
import { RevenueChart, TopProductsChart } from "../components/Charts";
import { useWorkspace } from "../lib/store";
import {
  demandRows,
  topProducts,
  revenue,
  salesSeries,
  inventoryValue,
  npr,
  downloadCsv,
  activeProducts,
  totalCredit,
} from "../lib/domain";
export function Forecast() {
  const { workspace: w } = useWorkspace();
  const [search, setSearch] = useState("");
  const rows = demandRows(w);
  const filtered = rows.filter((r) =>
    (r.product.name + " " + r.product.sku)
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  const rising = rows.filter((r) => r.trend === "Rising").length;
  const risk = rows.filter((r) => r.cover !== null && r.cover < 7).length;
  return (
    <div className="stack">
      <PageHeading
        eyebrow="DEMAND INTELLIGENCE"
        title="Demand forecast"
        subtitle="Understand recent movement and plan your next restock."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={16} />}
            onClick={() =>
              downloadCsv("demand-forecast.csv", [
                [
                  "Product",
                  "Recent 7d",
                  "Prior 7d",
                  "30d avg units/day",
                  "Stock",
                  "Estimated cover",
                  "Trend",
                ],
                ...rows.map((r) => [
                  r.product.name,
                  r.recent,
                  r.prior,
                  r.dailyRate.toFixed(2),
                  r.product.stock,
                  r.cover === null ? "No recent sales" : r.cover.toFixed(1),
                  r.trend,
                ]),
              ])
            }
          >
            Export forecast
          </Button>
        }
      />
      <div className="stats-grid stats-three">
        <StatCard
          label="Demand rising"
          value={String(rising)}
          detail="More sales than prior 7 days"
          icon={<TrendingUp size={20} />}
          tone="violet"
        />
        <StatCard
          label="Under 7 days cover"
          value={String(risk)}
          detail="Based on recent average sales"
          icon={<Target size={20} />}
          tone="amber"
        />
        <StatCard
          label="Products analyzed"
          value={String(rows.length)}
          detail="Active product records"
          icon={<Boxes size={20} />}
          tone="blue"
        />
      </div>
      <Notice>
        Forecast estimates use a simple 30-day daily sales average and compare
        the last 7 days against the previous 7. They are not a trained model;
        stockouts, seasonality and sparse history may change results.
      </Notice>
      <Panel>
        <PanelHeading
          title="Product demand outlook"
          subtitle="Current stock divided by recorded daily demand estimates coverage."
        />
        <div className="table-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search products…"
          />
        </div>
        {filtered.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th><LocalText text='Product'/></th>
                  <th>Last 7d</th>
                  <th>Prior 7d</th>
                  <th>Avg units/day</th>
                  <th><LocalText text='Stock'/></th>
                  <th>Est. cover</th>
                  <th>Trend</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.product.id}>
                    <td>
                      <strong>{r.product.name}</strong>
                      <small className="sku">{r.product.sku}</small>
                    </td>
                    <td>{r.recent}</td>
                    <td>{r.prior}</td>
                    <td>{r.dailyRate.toFixed(1)}</td>
                    <td>{r.product.stock}</td>
                    <td>
                      {r.cover === null ? "—" : r.cover.toFixed(1) + " days"}
                    </td>
                    <td>
                      <Badge
                        tone={
                          r.trend === "Rising"
                            ? "green"
                            : r.trend === "Falling"
                              ? "amber"
                              : "neutral"
                        }
                      >
                        {r.trend}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No matching products"
            description="Add inventory or change your search."
          />
        )}
      </Panel>
    </div>
  );
}
export function Analytics() {
  const { workspace: w } = useWorkspace();
  const [range, setRange] = useState(30);
  const [sort, setSort] = useState<"top" | "slow">("top");
  const series = salesSeries(w.sales, range);
  const top = topProducts(w, range);
  const orders = series.reduce((n, s) => n + s.orders, 0);
  const rev = revenue(w.sales, range);
  return (
    <div className="stack">
      <RetailAnalytics/>
      <PageHeading
        eyebrow="BUSINESS PERFORMANCE"
        title="Analytics"
        subtitle="A clear picture of revenue, stock and product movement."
        actions={
          <Button
            variant="secondary"
            icon={<Download size={16} />}
            onClick={() =>
              downloadCsv("sales-analytics.csv", [
                ["Date", "Revenue NPR", "Orders"],
                ...series.map((s) => [s.day, s.revenue, s.orders]),
              ])
            }
          >
            Export report
          </Button>
        }
      />
      <div className="range-row">
        <span>Reporting period</span>
        <div className="segmented">
          {[1, 7, 14, 30].map((d) => (
            <button
              className={range === d ? "selected" : ""}
              onClick={() => setRange(d)}
              key={d}
            >
              {d === 1 ? "Today" : d + " days"}
            </button>
          ))}
        </div>
      </div>
      <div className="stats-grid">
        <StatCard
          label="Sales revenue"
          value={npr(rev)}
          detail={"Last " + range + " days"}
          icon={<Wallet size={20} />}
          tone="blue"
        />
        <StatCard
          label="Transactions"
          value={String(orders)}
          detail="Recorded sales"
          icon={<ShoppingBag size={20} />}
          tone="violet"
        />
        <StatCard
          label="Avg. order value"
          value={npr(orders ? rev / orders : 0)}
          detail="Revenue / sales transactions"
          icon={<BarChart3 size={20} />}
          tone="green"
        />
        <StatCard
          label="Inventory value"
          value={npr(inventoryValue(w.products))}
          detail="Current cost of active inventory"
          icon={<Boxes size={20} />}
          tone="amber"
        />
      </div>
      <div className="two-col">
        <Panel>
          <PanelHeading
            title="Revenue trend"
            subtitle={"Recorded sales · " + range + " days"}
          />
          <RevenueChart data={series} />
        </Panel>
        <Panel>
          <PanelHeading
            title="Top-selling products"
            subtitle="Ranked by quantity sold"
          />
          {top.some((x) => x.units > 0) ? (
            <TopProductsChart
              data={top
                .filter((x) => x.units > 0)
                .slice(0, 5)
                .map((x) => ({ name: x.product.name, units: x.units }))}
            />
          ) : (
            <Empty
              title="No sales in this period"
              description="Record sales to see the product ranking."
            />
          )}
        </Panel>
      </div>
      <Panel>
        <PanelHeading
          title="Product performance"
          subtitle="Revenue and units sold in the selected period."
          action={
            <Select
              aria-label="Product ranking"
              value={sort}
              onChange={(e) => setSort(e.target.value as "top" | "slow")}
            >
              <option value="top">Best-selling first</option>
              <option value="slow">Slow-moving first</option>
            </Select>
          }
        />
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th><LocalText text='Product'/></th>
                <th><LocalText text='Category'/></th>
                <th><LocalText text='Units sold'/></th>
                <th><LocalText text='Sales revenue'/></th>
                <th>Current stock</th>
              </tr>
            </thead>
            <tbody>
              {(sort === "slow" ? [...top].reverse() : top).map((x) => (
                <tr key={x.product.id}>
                  <td>
                    <strong>{x.product.name}</strong>
                  </td>
                  <td>{x.product.category}</td>
                  <td>{x.units}</td>
                  <td>{npr(x.revenue)}</td>
                  <td>{x.product.stock}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
