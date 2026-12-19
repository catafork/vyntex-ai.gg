import {useLive} from "../live/Session";
import { useEffect, useMemo, useState } from "react";
import {
  NavLink,
  Link,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  Boxes,
  Package,
  ReceiptText,
  UsersRound,
  WalletCards,
  ScanLine,
  ChartNoAxesCombined,
  Sparkles,
  BrainCircuit,
  ChartColumnIncreasing,
  Settings,
  Search,
  Bell,
  Menu,
  X,
  ChevronDown,
  Store,
  ArrowUpRight,
  ChevronRight,
  CircleHelp,
  PanelLeftClose,
  CircleAlert,
  Command,
  Zap,
  LogOut,
  UserRound,
  Globe2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useWorkspace } from "../lib/store";
import { lowStock } from "../lib/domain";
import { translate } from "../lib/i18n";
import { Logo, Modal, SearchInput, Badge, Button, Empty } from "./ui";
const groups = [
  {
    title: "WORKSPACE",
    items: [
      { key: "overview", path: "/app", icon: LayoutDashboard },
      { key: "inventory", path: "/app/inventory", icon: Boxes },
      { key: "products", path: "/app/products", icon: Package },
      { key: "Checkout", path: "/app/pos", icon: ScanLine },
      { key: "Warehouse", path: "/app/warehouse", icon: Boxes },
      { key: "sales", path: "/app/sales", icon: ReceiptText },
      { key: "customers", path: "/app/customers", icon: UsersRound },
      { key: "udhaaro", path: "/app/udhaaro", icon: WalletCards },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { key: "Intelligence lab", path: "/app/intelligence", icon: BrainCircuit },
      { key: "smartbuy", path: "/app/smartbuy", icon: Sparkles },
      { key: "invoices", path: "/app/invoices", icon: ScanLine },
      { key: "forecast", path: "/app/forecast", icon: ChartNoAxesCombined },
      { key: "analytics", path: "/app/analytics", icon: ChartColumnIncreasing },
      { key: "assistant", path: "/app/assistant", icon: BrainCircuit },
    ],
  },
  {
    title: "PREFERENCES",
    items: [{ key: "Admin demo", path: "/app/admin", icon: Store }, { key: "settings", path: "/app/settings", icon: Settings }],
  },
];
const routes = groups.flatMap((g) => g.items);
export default function Shell() {
  const {user:liveUser}=useLive();
  const { workspace, activeId, retailers, switchRetailer, update } = useWorkspace();
  const { shop } = workspace;
  const [mobile, setMobile] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [palette, setPalette] = useState(false);
  const [query, setQuery] = useState("");
  const [notifications, setNotifications] = useState(false);
  const [profile, setProfile] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const low = lowStock(workspace);
  const current = routes.find((x) => x.path === location.pathname) || routes[0];
  useEffect(() => {
    setMobile(false);
    setNotifications(false);
    setProfile(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((x) => !x);
        setQuery("");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const matches = useMemo(
    () =>
      routes.filter(
        (x) =>
          translate(x.key, shop.language)
            .toLowerCase()
            .includes(query.toLowerCase()) ||
          x.key.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, shop.language],
  );
  const key = query.trim().toLowerCase();
  const results = key
    ? [
        ...workspace.products
          .filter(
            (p) =>
              !p.archived && (p.name + " " + p.sku).toLowerCase().includes(key),
          )
          .map((p) => ({
            name: p.name,
            detail: p.stock + " left",
            path: "/app/inventory?q=" + encodeURIComponent(p.sku),
          })),
        ...workspace.customers
          .filter((c) => (c.name + " " + c.phone).toLowerCase().includes(key))
          .map((c) => ({
            name: c.name,
            detail: "Customer",
            path: "/app/customers?q=" + encodeURIComponent(c.name),
          })),
      ].slice(0, 10)
    : [];
  const nav = (path: string) => {
    setPalette(false);
    setQuery("");
    navigate(path);
  };
  return (
    <div lang={shop.language==="ne"?"ne":"en"} className={"app-shell " + (collapsed ? "sidebar-collapsed" : "")}>
      {mobile && (
        <div className="mobile-overlay" onClick={() => setMobile(false)} />
      )}
      <aside className={"sidebar " + (mobile ? "mobile-open" : "")}>
        <div className="sidebar-brand">
          <Link to="/" aria-label="VYNTEX AI home">
            <Logo compact={collapsed} />
          </Link>
          <button
            className="collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label="Toggle sidebar"
          >
            <PanelLeftClose size={16} />
          </button>
          <button
            className="mobile-close icon-btn"
            onClick={() => setMobile(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-select">
          <div className="store-avatar">
            <Store size={18} />
          </div>
          <div className="workspace-title">
            <select aria-label="Select retailer" className="retail-switch" value={activeId} onChange={e=>switchRetailer(e.target.value)}>{retailers.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
            <small>
              {workspace.fixture ? "Demo workspace" : "Local workspace"}
            </small>
          </div>
          <Link
            title="Workspace settings"
            to="/app/settings"
            className="workspace-chevron"
          >
            <ChevronDown size={15} />
          </Link>
        </div>
        <nav aria-label="Main navigation" className="sidebar-nav">
          {groups.map((g) => (
            <div className="nav-group" key={g.title}>
              <div className="nav-label">{shop.language==="ne"?(({WORKSPACE:"मेरो पसल",INTELLIGENCE:"पसलको जानकारी",PREFERENCES:"सेटिङ"} as Record<string,string>)[g.title]||g.title):g.title}</div>
              {g.items.map((item) => (
                <NavLink
                  end={item.path === "/app"}
                  key={item.key}
                  to={item.path}
                  title={translate(item.key, shop.language)}
                  className={({ isActive }) =>
                    "nav-item " +
                    (isActive ? "nav-active " : "") +
                    (item.key === "smartbuy" ? "nav-smartbuy" : "")
                  }
                >
                  <item.icon size={18} strokeWidth={1.8} />
                  <span>{translate(item.key, shop.language)}</span>
                  {item.key === "smartbuy" && (
                    <span className="nav-ai">AI</span>
                  )}
                  {item.key === "inventory" && low.length > 0 && (
                    <span className="nav-count">{low.length}</span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/app/smartbuy" className="sidebar-tip">
            <Zap size={16} />
            <div>
              <strong>Make every rupee count.</strong>
              <small>Plan your next purchase</small>
            </div>
            <ArrowUpRight size={15} />
          </Link>
          <div className="sidebar-bottom-row">
            <div className="status-indicator">
              <span />
              Local demo
            </div>
            <Link title="Settings & help" to="/app/settings">
              <CircleHelp size={18} />
            </Link>
          </div>
        </div>
      </aside>
      <div className="app-main">
        <header className="topbar">
          <div className="breadcrumb">
            <button
              className="mobile-menu icon-btn"
              onClick={() => setMobile(true)}
              aria-label="Open menu"
            >
              <Menu size={23} />
            </button>
            <Link to="/app">Workspace</Link>
            <ChevronRight size={14} />
            <span>{translate(current.key, shop.language)}</span>
          </div>
          <div className="topbar-actions">
            <button className="btn btn-secondary" aria-label="Change language" onClick={()=>update(old=>({...old,shop:{...old.shop,language:shop.language==="ne"?"en":"ne"}}))}><Globe2 size={16}/>{shop.language==="ne"?"English":"नेपाली"}</button>
            <button
              className="top-search"
              onClick={() => {
                setQuery("");
                setPalette(true);
              }}
            >
              <Search size={17} />
              <span>Search workspace</span>
              <kbd>
                <Command size={11} /> K
              </kbd>
            </button>
            <Link className="top-demo" to="/app/settings">
              <span className="live-dot" />{" "}
              {workspace.fixture ? "Sample data" : "Local mode"}
            </Link>
            <div className="header-popover-wrap">
              <button
                aria-label="Low stock notifications"
                className="icon-btn bell-btn"
                onClick={() => {
                  setNotifications(!notifications);
                  setProfile(false);
                }}
              >
                <Bell size={19} />
                {low.length > 0 && <i />}
              </button>
              <AnimatePresence>
                {notifications && (
                  <motion.div
                    className="header-popover"
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="popover-title">
                      <strong>Stock alerts</strong>
                      <Badge tone={low.length ? "amber" : "green"}>
                        {low.length} items
                      </Badge>
                    </div>
                    {low.length ? (
                      low.slice(0, 5).map((p) => (
                        <Link
                          to="/app/inventory"
                          key={p.id}
                          className="notification-row"
                        >
                          <div className="alert-icon">
                            <CircleAlert size={17} />
                          </div>
                          <div>
                            <strong>{p.name}</strong>
                            <small>
                              {p.stock} units left · minimum {p.minStock}
                            </small>
                          </div>
                          <ChevronRight size={15} />
                        </Link>
                      ))
                    ) : (
                      <p className="muted popover-empty">
                        All active products are above their minimum levels.
                      </p>
                    )}
                    <Link className="text-link" to="/app/inventory">
                      View inventory <ArrowUpRight size={14} />
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="header-divider" />
            <div className="header-popover-wrap">
              <button
                className="profile-trigger"
                aria-label="Account menu"
                onClick={() => {
                  setProfile(!profile);
                  setNotifications(false);
                }}
              >
                <div className="avatar">
                  {shop.owner.slice(0, 2).toUpperCase()}
                </div>
                <div className="profile-label">
                  <strong>{shop.owner}</strong>
                  <small>Store owner</small>
                </div>
                <ChevronDown size={14} />
              </button>
              <AnimatePresence>
                {profile && (
                  <motion.div
                    className="header-popover profile-popover"
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <Link to="/app/settings">
                      <UserRound size={17} />
                      Workspace profile
                    </Link>
                    <Link to="/app/settings">
                      <Globe2 size={17} />
                      Language & currency
                    </Link>
                    <Link to="/">
                      <LogOut size={17} />
                      Return to home
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>
        <main className="page-area">
          <div className="demo-live-banner">Demo workspace · sample data stored in this browser <Link to={liveUser?.is_admin?"/platform-admin":liveUser?"/live":"/login"}>{liveUser?.is_admin?"Return to platform admin →":"Open your real shop →"}</Link></div><Outlet key={activeId} />
        </main>
        <footer className="app-footer">
          <span>VYNTEX AI · Retail intelligence</span>
          <span>Frontend demo · Data stored in this browser</span>
        </footer>
      </div>
      {palette && (
        <Modal
          title="Quick navigation"
          subtitle="Find a page, a product by SKU, or a customer by name."
          onClose={() => setPalette(false)}
        >
          <SearchInput
            placeholder="Search pages, products or customers…"
            value={query}
            onChange={setQuery}
          />
          <div className="command-list">
            {matches.map((item) => (
              <button key={item.key} onClick={() => nav(item.path)}>
                <item.icon size={18} />
                <span>{translate(item.key, shop.language)}</span>
                <ChevronRight size={15} />
              </button>
            ))}
            {results.length > 0 && (
              <div className="vx-find">Workspace results</div>
            )}
            {results.map((result, i) => (
              <button key={i} onClick={() => nav(result.path)}>
                <Search size={16} />
                <span>{result.name}</span>
                <small>{result.detail}</small>
                <ChevronRight size={15} />
              </button>
            ))}
            {!matches.length && !results.length && (
              <Empty title="No matches" description="Try another page name." />
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
