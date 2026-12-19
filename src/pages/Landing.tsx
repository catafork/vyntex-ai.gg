import {useLive} from "../live/Session";
import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ChartNoAxesCombined,
  Boxes,
  Menu,
  X,
  ScanLine,
  Sparkles,
  WalletCards,
  Play,
  ChevronDown,
  Check,
  Plus,
  Minus,
  ShoppingBag,
  PackageCheck,
  ReceiptText,
  ChevronRight,
  Pause,
  RotateCcw,
} from "lucide-react";
import { Button, Field, Input, Logo, Notice, Modal } from "../components/ui";
import { emptyWorkspace, seedWorkspace } from "../lib/demo";
import {
  buildSmartBuyPlan,
  npr,
  lowStock,
  salesSeries,
  totalCredit,
} from "../lib/domain";
import { useWorkspace } from "../lib/store";
import "./home.css";
const features = [
  {
    name: "Inventory",
    path: "inventory",
    icon: Boxes,
    color: "#b88b54",
    desc: "Spot stockouts before your next order.",
  },
  {
    name: "SmartBuy AI",
    path: "smartbuy",
    icon: Sparkles,
    color: "#4e927c",
    desc: "Prioritize purchases within a budget.",
  },
  {
    name: "Sales analytics",
    path: "analytics",
    icon: ChartNoAxesCombined,
    color: "#62969a",
    desc: "See which products sell the fastest.",
  },
  {
    name: "Digital Udhaaro",
    path: "udhaaro",
    icon: WalletCards,
    color: "#ffab83",
    desc: "Track customer credit and repayments.",
  },
  {
    name: "Invoice review",
    path: "invoices",
    icon: ScanLine,
    color: "#a18b65",
    desc: "Verify supplier costs and update stock.",
  },
];
const questions = [
  [
    "How does SmartBuy decide what to order?",
    "It ranks products by stockout risk and compares available units with your minimum stock and recent sales. It uses recorded purchase costs to keep the recommended quantities within your budget.",
  ],
  [
    "What if I have no sales history?",
    "Set a minimum stock level and a purchase price for each product. SmartBuy uses these until you have sales data. Products with missing costs are flagged and skipped.",
  ],
  [
    "Can I use Vyntex offline?",
    "Yes. Open the standalone HTML file in a modern browser. Records are stored in that browser and may be lost if you clear site data or move the file. Export a copy from Settings to keep a backup.",
  ],
  [
    "Does the demo use real shop data?",
    "The sample store is fictional. You can also start with a blank workspace. This preview runs locally with rule-based calculations, manual invoice verification and no cloud account.",
  ],
];
const steps = [
  {
    title: "Check the shelves",
    text: "See which products are running low and how many units are left.",
    icon: Boxes,
    path: "inventory",
  },
  {
    title: "Record a sale",
    text: "A confirmed sale updates your revenue and subtracts the units sold from stock.",
    icon: ReceiptText,
    path: "sales",
  },
  {
    title: "Track Udhaaro",
    text: "A credit sale adds to the customer’s balance. Record a repayment when they settle up.",
    icon: WalletCards,
    path: "udhaaro",
  },
  {
    title: "Plan your next order",
    text: "Set a budget. SmartBuy uses recent demand, stock and unit costs to suggest quantities.",
    icon: Sparkles,
    path: "smartbuy",
  },
];
function Tour({ close }: { close: () => void }) {
  const reduce = useReducedMotion();
  const [i, select] = useState(0),
    [play, setPlay] = useState(!reduce);
  const demo = useMemo(() => seedWorkspace(), []);
  const step = steps[i];
  useEffect(() => {
    if (!play) return;
    const t = setTimeout(() => {
      if (i === 3) setPlay(false);
      else select(i + 1);
    }, 5200);
    return () => clearTimeout(t);
  }, [play, i]);
  const sale = demo.sales[0];
  const rows =
    i === 0
      ? lowStock(demo)
          .slice(0, 3)
          .map((p) => [p.name, p.stock + " left"])
      : i === 1
        ? [
            ...sale.lines.map((l) => [
              l.name + " × " + l.quantity,
              npr(l.quantity * l.unitPrice),
            ]),
            ["Total sale", npr(sale.total)],
          ]
        : i === 2
          ? [
              ["Customer records", String(demo.customers.length)],
              ["Outstanding balance", npr(totalCredit(demo))],
            ]
          : buildSmartBuyPlan(demo, 10000)
              .lines.slice(0, 3)
              .map((l) => [l.product.name + " × " + l.quantity, npr(l.cost)]);
  return (
    <Modal
      title="Product tour"
      subtitle="Himalayan Mart · Sample data"
      onClose={close}
    >
      <div className="tour-track">
        {steps.map((s, j) => (
          <button
            key={j}
            aria-label={s.title}
            aria-current={i === j ? "step" : undefined}
            onClick={() => {
              select(j);
              setPlay(false);
            }}
          />
        ))}
      </div>
      <motion.div
        className="tour-step"
        key={i}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <step.icon size={32} />
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        {rows.map(([label, value]) => (
          <div className="tour-line" key={label}>
            <span>{label}</span>
            <b>{value}</b>
          </div>
        ))}
      </motion.div>
      <div className="tour-actions">
        <button
          className="icon-btn"
          aria-label={play ? "Pause" : "Play"}
          onClick={() => {
            if (!play && i === 3) select(0);
            setPlay(!play);
          }}
        >
          {play ? <Pause /> : i === 3 ? <RotateCcw /> : <Play />}
        </button>
        <Button
          variant="secondary"
          disabled={i === 0}
          onClick={() => {
            setPlay(false);
            select(i - 1);
          }}
        >
          Back
        </Button>
        {i < 3 ? (
          <Button
            onClick={() => {
              setPlay(false);
              select(i + 1);
            }}
          >
            Next <ArrowRight size={16} />
          </Button>
        ) : (
          <Link className="btn btn-primary" to="/app/smartbuy">
            Try SmartBuy
          </Link>
        )}
      </div>
    </Modal>
  );
}
function Simulator() {
  const [budget, change] = useState(10000);
  const demo = useMemo(() => seedWorkspace(), []);
  const plan = useMemo(() => buildSmartBuyPlan(demo, budget), [demo, budget]);
  return (
    <section id="planner" className="vx-bound sim">
      <div>
        <div className="vx-label">
          <Sparkles size={17} /> SMARTBUY AI
        </div>
        <h2>
          What can you buy <br />
          with <em>{npr(budget)}?</em>
        </h2>
        <p>
          Slide the budget to see how a sample shop’s order changes. SmartBuy
          prioritizes stockouts, then checks demand and unit costs.
        </p>
        <input
          type="range"
          min={1000}
          max={30000}
          step={500}
          aria-label="Sample purchasing budget"
          aria-valuetext={npr(budget)}
          value={budget}
          onChange={(e) => change(+e.target.value)}
          style={{
            background:
              "linear-gradient(90deg,#9272ff " +
              (budget - 1000) / 290 +
              "%,#2e2e48 0)",
          }}
        />
        <div className="range-scale">
          <span>NPR 1,000</span>
          <span>NPR 30,000</span>
        </div>
        <Link className="vx-link" to={"/app/smartbuy?budget=" + budget}>
          Use this budget in my workspace <ArrowRight size={17} />
        </Link>
      </div>
      <div className="order-sample">
        <header>
          <span>
            <ShoppingBag /> Suggested order
          </span>
          <small>Sample store</small>
        </header>
        <div className="sample-rows">
          <AnimatePresence initial={false}>
            {plan.lines.map((l) => (
              <motion.div
                layout
                key={l.product.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                className="order-line"
              >
                <span>{l.product.name}</span>
                <small>× {l.quantity}</small>
                <strong>{npr(l.cost)}</strong>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <footer>
          <div>
            <small>Order total</small>
            <b>{npr(plan.spent)}</b>
          </div>
          <div>
            <small>Remaining</small>
            <b>{npr(plan.remaining)}</b>
          </div>
        </footer>
      </div>
    </section>
  );
}
export function Landing() {
  const {user:liveUser}=useLive();
  const [menu, setMenu] = useState(false),
    [drop, setDrop] = useState(false),
    [tour, setTour] = useState(false),
    [faq, setFaq] = useState(-1);
  const { workspace } = useWorkspace();
  const reduce = useReducedMotion();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setDrop(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const jump = (id: string) => {
    setDrop(false);
    setMenu(false);
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduce ? "instant" : "smooth" });
  };
  return (
    <main
      className="vx-home"
      onClick={() => {
        setDrop(false);
        setMenu(false);
      }}
    >
      <header className="vx-nav vx-bound" onClick={(e) => e.stopPropagation()}>
        <Link to="/" aria-label="Vyntex home">
          <Logo />
        </Link>
        <nav className={menu ? "shown" : ""}>
          <div className="vx-menu">
            <button aria-expanded={drop} onClick={() => setDrop(!drop)}>
              Features <ChevronDown size={15} />
            </button>
            {drop && (
              <div className="feature-pop">
                {features.map((f) => (
                  <Link key={f.path} to={"/app/" + f.path}>
                    <f.icon color={f.color} />
                    <span>
                      {f.name}
                      <small>{f.desc}</small>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <button onClick={() => jump("planner")}>SmartBuy AI</button>
          <button onClick={() => jump("process")}>How it works</button>
          <button onClick={() => jump("faq")}>FAQ</button>
          {menu && <Link to={liveUser?.is_admin?"/platform-admin":liveUser?"/live":"/login"}>{liveUser?.is_admin?"Platform admin":liveUser?"My shop":"Sign in"}</Link>}
        </nav>
        <div className="vx-account">
          <Link to={liveUser?.is_admin?"/platform-admin":liveUser?"/live":"/login"}>{liveUser?.is_admin?"Platform admin":liveUser?"My shop":"Sign in"}</Link>
          <Link to="/setup" className="vx-button primary">
            Get started <ArrowUpRight size={17} />
          </Link>
          <button
            aria-label="Toggle menu"
            aria-expanded={menu}
            className="vx-burger"
            onClick={() => {
              setMenu(!menu);
              setDrop(false);
            }}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <section className="vx-hero vx-bound">
        <div className="retail-board">
          <div className="board-head"><span><ShoppingBag size={17} /> SHOP PERFORMANCE</span><span className="board-live">● {workspace.fixture ? "Demo workspace" : "Your workspace"}</span></div>
          <div className="board-kpi"><small>Revenue · last 7 days</small><strong>{npr(salesSeries(workspace.sales, 7).reduce((sum, day) => sum + day.revenue, 0))}</strong></div>
          <div className="board-chart" aria-label="Seven day revenue chart">{salesSeries(workspace.sales, 7).map((day, i, days) => <div className="board-column" key={day.day}><small>{npr(day.revenue)}</small><div className="board-bar-track"><motion.div initial={{scaleY:0}} animate={{scaleY:1}} transition={{delay: i * .07, duration:.5}} style={{height: `${Math.max(2, day.revenue / Math.max(1, ...days.map(d => d.revenue)) * 100)}%`}} /></div><small>{day.day}</small></div>)}</div>
          <div className="board-bottom"><Link to="/app/inventory"><small>Low stock items</small><strong>{lowStock(workspace).length}</strong><ArrowUpRight size={17}/></Link><Link to="/app/sales"><small>Recorded sales</small><strong>{workspace.sales.length}</strong><ArrowUpRight size={17}/></Link></div>
          <Link className="board-link" to="/app">Explore demo dashboard <ArrowRight size={17}/></Link>
        </div>
        <motion.div
          className="vx-intro"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
        >
          <div className="vx-tag">
            <span className="edition-dot" /> BUILT FOR NEPALI RETAIL
          </div>
          <h1>
            Know your stock.
            <br />
            <em>Own your next move.</em>
          </h1>
          <p>
            Track sales, manage inventory and plan your next purchase with
            SmartBuy AI. One workspace for your entire shop.
          </p>
          <div className="vx-ctas">
            <Link className="vx-button primary" to="/app">
              {workspace.fixture ? "Explore demo" : "Open workspace"}{" "}
              <ArrowRight size={20} />
            </Link>
            <button className="vx-button quiet" onClick={() => setTour(true)}>
              <Play size={15} fill="currentColor" /> Watch tour
            </button>
          </div>
        </motion.div>
      </section>
      <section className="vx-bound signature-strip" aria-label="Workspace overview">
        <div><span>01 / OPERATIONS</span><strong>Inventory & sales</strong><p>Keep daily shop activity in one place.</p></div>
        <div><span>02 / CASH FLOW</span><strong>Customer credit</strong><p>Track outstanding balances and payments.</p></div>
        <div><span>03 / PLANNING</span><strong>Smarter purchases</strong><p>Plan replenishment around your budget.</p></div>
      </section>
      <section className="vx-bound vx-tools" aria-label="Explore tools">
        {features.map((f) => (
          <Link key={f.path} to={"/app/" + f.path}>
            <f.icon size={27} strokeWidth={1.7} color={f.color} />
            {f.name}
          </Link>
        ))}
      </section>
      <Simulator />
      <section className="vx-bound process" id="process">
        <div className="vx-label">HOW IT WORKS</div>
        <h2>
          From the shelf to the <em>next order.</em>
        </h2>
        <div>
          {steps.map((s, i) => (
            <motion.article
              key={s.path}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07 }}
            >
              <Link to={"/app/" + s.path}>
                <s.icon size={29} />
                <ArrowUpRight size={19} />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </Link>
            </motion.article>
          ))}
        </div>
      </section>
      <section className="vx-bound faq" id="faq">
        <div>
          <div className="vx-label">FAQ</div>
          <h2>Good to know.</h2>
        </div>
        <div>
          {questions.map(([q, a], i) => (
            <article key={q}>
              <button
                onClick={() => setFaq(faq === i ? -1 : i)}
                aria-expanded={faq === i}
              >
                {q}
                {faq === i ? <Minus size={19} /> : <Plus size={19} />}
              </button>
              {faq === i && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {a}
                </motion.p>
              )}
            </article>
          ))}
        </div>
      </section>
      <footer className="vx-bound vx-foot">
        <Logo />
        <Link to="/app" className="vx-link">
          Open workspace <ArrowUpRight size={18} />
        </Link>
      </footer>
      {tour && <Tour close={() => setTour(false)} />}
    </main>
  );
}
export function Login() {
  const navigate = useNavigate();
  const { workspace, update } = useWorkspace();
  const [name, setName] = useState(
    workspace.shop.owner === "Shop owner" ? "" : workspace.shop.owner,
  );
  return (
    <div className="auth-page">
      <div className="auth-left">
        <Link to="/" className="back-link">
          <ArrowLeft size={18} /> Back to home
        </Link>
        <Logo />
        <h1>Welcome back.</h1>
        <p>Open your local VYNTEX demo workspace.</p>
        <Notice>
          Authentication is not connected yet. No real password or credentials
          are required for this frontend demonstration.
        </Notice>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim())
              update((w) => ({
                ...w,
                shop: { ...w.shop, owner: name.trim() },
              }));
            navigate("/app");
          }}
        >
          <Field label="Display name (optional)">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={50}
            />
          </Field>
          <Button
            type="submit"
            className="full-width"
            icon={<ArrowRight size={18} />}
          >
            Enter demo workspace
          </Button>
        </form>
        <div className="auth-bottom">
          Starting fresh? <Link to="/setup">Create a workspace</Link>
        </div>
      </div>
      <div className="auth-visual">
        <img src="/assets/retail-hero.png" alt="VYNTEX retail concept" />
        <div>
          <span className="eyebrow">VYNTEX SMARTBUY AI</span>
          <h2>Know what to restock next.</h2>
        </div>
      </div>
    </div>
  );
}
export function Setup() {
  const { replace, notify } = useWorkspace();
  const navigate = useNavigate();
  const [shop, setShop] = useState("");
  const [owner, setOwner] = useState("");
  const [sample, setSample] = useState(true);
  return (
    <div className="auth-page">
      <div className="auth-left">
        <Link to="/" className="back-link">
          <ArrowLeft size={18} /> Back to home
        </Link>
        <Logo />
        <h1>Your shop, your workspace.</h1>
        <p>Choose a shop name and a starting inventory for this browser.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!shop.trim() || !owner.trim()) return;
            const w = sample ? seedWorkspace() : emptyWorkspace();
            replace({
              ...w,
              shop: { ...w.shop, name: shop.trim(), owner: owner.trim() },
            });
            notify("Workspace created.");
            navigate("/app");
          }}
        >
          <Field label="Shop name">
            <Input
              required
              value={shop}
              onChange={(e) => setShop(e.target.value)}
              placeholder="e.g. Himalayan Mart"
              maxLength={60}
            />
          </Field>
          <Field label="Owner name">
            <Input
              required
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
              placeholder="Your name"
              maxLength={60}
            />
          </Field>
          <label className="toggle-row">
            <span>
              <strong>Use sample data</strong>
              <small>Start with clearly labeled fictional shop records.</small>
            </span>
            <input
              type="checkbox"
              checked={sample}
              onChange={(e) => setSample(e.target.checked)}
            />
          </label>
          <Notice tone="warning">
            Creating a workspace replaces the current browser demo records.
          </Notice>
          <Button
            type="submit"
            className="full-width"
            icon={<ArrowRight size={18} />}
          >
            Create local workspace
          </Button>
        </form>
        <div className="auth-bottom">
          Have a workspace? <Link to="/login">Open it</Link>
        </div>
      </div>
      <div className="auth-visual">
        <img src="/assets/retail-hero.png" alt="VYNTEX retail concept" />
        <div>
          <span className="eyebrow">RETAIL INTELLIGENCE</span>
          <h2>Your store at a glance.</h2>
        </div>
      </div>
    </div>
  );
}
