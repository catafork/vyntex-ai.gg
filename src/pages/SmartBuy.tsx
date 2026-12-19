import { LocalText } from "../lib/ne";
import { Link, useSearchParams } from "react-router-dom";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  Sparkles,
  Target,
  Wallet,
  Package,
  SlidersHorizontal,
} from "lucide-react";
import {
  PageHeading,
  Panel,
  PanelHeading,
  Field,
  Input,
  Select,
  Button,
  Notice,
  Badge,
  Empty,
  StatCard,
} from "../components/ui";
import { useWorkspace } from "../lib/store";
import { buildSmartBuyPlan, downloadCsv, npr } from "../lib/domain";
import type { PurchasePlan } from "../lib/types";
export default function SmartBuy() {
  const { workspace, notify } = useWorkspace();
  const [params] = useSearchParams();
  const proposed = Number(params.get("budget"));
  const [budget, setBudget] = useState(
    proposed > 0 && proposed <= 1e9 ? String(proposed) : "10000",
  );
  const [days, setDays] = useState("14");
  const [plan, setPlan] = useState<PurchasePlan | null>(null);
  const generate = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setPlan(buildSmartBuyPlan(workspace, Number(budget), Number(days)));
      notify("Purchase plan calculated from your workspace.");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  return (
    <div className="stack">
      <PageHeading
        eyebrow="INTELLIGENT PURCHASING"
        title="SmartBuy AI"
        subtitle="Prioritize the right products, within the money you actually have."
      />
      <div className="smartbuy-banner">
        <div className="hero-orbit orbit-one" />
        <div className="hero-orbit orbit-two" />
        <div>
          <span className="hero-feature-label">
            <Sparkles size={17} /> BUDGET-FIRST PLANNING
          </span>
          <h2>
            Less guesswork.
            <br />
            <span>More confidence.</span>
          </h2>
          <p>
            We combine your current stock, 30-day recorded sales and unit
            purchase costs into a practical restocking plan.
          </p>
        </div>
        <div className="planning-graphic">
          <div>
            <Wallet size={28} />
            <span>Budget</span>
          </div>
          <ArrowRight size={18} />
          <div>
            <Target size={28} />
            <span>Prioritize</span>
          </div>
          <ArrowRight size={18} />
          <div>
            <Package size={28} />
            <span>Restock</span>
          </div>
        </div>
      </div>
      <div className="planner-layout">
        <Panel>
          <PanelHeading
            title="Plan your purchase"
            subtitle="Set your constraints."
          />
          <form className="stack" onSubmit={generate}>
            <Field
              label="Available budget (NPR)"
              hint="Enter the amount you can spend on stock."
            >
              <Input
                required
                min={1}
                max={1e9}
                step=".01"
                type="number"
                value={budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  setPlan(null);
                }}
              />
            </Field>
            <div className="budget-chips">
              {[5000, 10000, 25000, 50000].map((n) => (
                <button
                  type="button"
                  key={n}
                  className={Number(budget) === n ? "selected" : ""}
                  onClick={() => {
                    setBudget(String(n));
                    setPlan(null);
                  }}
                >
                  {npr(n)}
                </button>
              ))}
            </div>
            <Field label="Target stock coverage">
              <Select
                value={days}
                onChange={(e) => {
                  setDays(e.target.value);
                  setPlan(null);
                }}
              >
                <option value="7">7 days</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
              </Select>
            </Field>
            <Button
              type="submit"
              icon={<Sparkles size={18} />}
              className="full-width"
            >
              Generate purchase plan
            </Button>
          </form>
        </Panel>
        <Panel className="plan-result">
          <PanelHeading
            title="Budget allocation"
            subtitle="Calculated from local workspace records."
            action={plan && <Badge tone="green">Calculated</Badge>}
          />
          {plan ? (
            <motion.div
              key={plan.spent + "-" + plan.budget}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="allocation-total">
                <span>Recommended spend</span>
                <strong>{npr(plan.spent, 2)}</strong>
                <span>of {npr(plan.budget, 2)} available</span>
              </div>
              <div className="budget-progress large">
                <i style={{ width: plan.utilization + "%" }} />
              </div>
              <div className="preview-summary">
                <span>{Math.round(plan.utilization)}% allocated</span>
                <strong>{npr(plan.remaining, 2)} remaining</strong>
              </div>
              <div className="allocation-detail">
                <div>
                  <Package size={20} />
                  <span>
                    Recommended products<strong>{plan.lines.length}</strong>
                  </span>
                </div>
                <div>
                  <Target size={20} />
                  <span>
                    Target coverage<strong>{plan.coverageDays} days</strong>
                  </span>
                </div>
                <div>
                  <CheckCircle2 size={20} />
                  <span>
                    Budget limit<strong>Respected</strong>
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <Empty
              icon={<SlidersHorizontal size={29} />}
              title="Your plan starts here"
              description="Choose an available budget and coverage period, then generate your purchase plan."
            />
          )}
        </Panel>
      </div>
      {plan && (
        <motion.div
          className="stack"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Panel>
            <PanelHeading
              title="Prioritized purchase list"
              subtitle="Quantities are whole units and total cost stays within the entered budget."
              action={
                <Button
                  variant="secondary"
                  icon={<Download size={16} />}
                  onClick={() =>
                    downloadCsv("smartbuy-plan.csv", [
                      [
                        "Product",
                        "Priority",
                        "Quantity",
                        "Unit cost NPR",
                        "Total NPR",
                        "Reason",
                      ],
                      ...plan.lines.map((l) => [
                        l.product.name,
                        l.priority,
                        l.quantity,
                        l.unitCost,
                        l.cost,
                        l.reason,
                      ]),
                    ])
                  }
                  disabled={!plan.lines.length}
                >
                  Export plan
                </Button>
              }
            />
            {plan.lines.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Product / priority</th>
                      <th>Buy qty</th>
                      <th><LocalText text='Unit cost'/></th>
                      <th>Estimated cost</th>
                      <th>Why this item?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.lines.map((l) => (
                      <tr key={l.product.id}>
                        <td>
                          <strong>{l.product.name}</strong>
                          <div className="sku">
                            <Badge
                              tone={
                                l.priority === "Critical"
                                  ? "red"
                                  : l.priority === "High"
                                    ? "amber"
                                    : "blue"
                              }
                            >
                              {l.priority}
                            </Badge>
                          </div>
                        </td>
                        <td className="numeric">{l.quantity}</td>
                        <td>{npr(l.unitCost, 2)}</td>
                        <td>
                          <strong>{npr(l.cost, 2)}</strong>
                        </td>
                        <td className="reason-cell">{l.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty
                title="No purchases recommended"
                description="Review the plan warnings and adjust the budget or coverage if needed."
              />
            )}
          </Panel>
          {plan.lines.length > 0 && (
            <div className="plan-handoff">
              <span>
                Ordering these items? Review quantities and supplier prices
                before adding stock.
              </span>
              <Link
                className="btn btn-primary"
                to="/app/invoices"
                state={{
                  draft: plan.lines.map((l) => ({
                    productId: l.product.id,
                    quantity: l.quantity,
                    unitCost: l.unitCost,
                  })),
                }}
              >
                Review as invoice <ArrowRight size={16} />
              </Link>
            </div>
          )}
          {plan.warnings.map((warning, i) => (
            <Notice key={i} tone="warning">
              {warning}
            </Notice>
          ))}
        </motion.div>
      )}
      <Notice>
        This is a deterministic planning preview, not a live AI service or a
        guarantee of future demand. Verify prices and supplier availability
        before purchasing.
      </Notice>
    </div>
  );
}
