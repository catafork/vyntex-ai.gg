import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Send,
  Trash2,
  Loader2,
  PackageSearch,
  WalletCards,
  TrendingUp,
  ShoppingCart,
} from "lucide-react";
import { motion } from "framer-motion";
import { PageHeading, Panel, Button, Notice } from "../components/ui";
import { useWorkspace } from "../lib/store";
import { askDemoGemini } from "../live/api";
import {
  buildSmartBuyPlan,
  lowStock,
  topProducts,
  totalCredit,
  revenue,
  inventoryValue,
  activeProducts,
} from "../lib/domain";
import type { Workspace } from "../lib/types";
type Message = { role: "user" | "assistant"; text: string };
function buildDemoContext(w: Workspace): Record<string, unknown> {
  const low = lowStock(w).map((p) => ({
    name: p.name,
    stock: p.stock,
    min_stock: p.minStock,
  }));
  const top = topProducts(w)
    .filter((x) => x.units > 0)
    .slice(0, 10)
    .map((x) => ({ name: x.product.name, units_sold_30_days: x.units }));
  let smartBuy10k: unknown = null;
  try {
    const p = buildSmartBuyPlan(w, 10000, 14);
    smartBuy10k = {
      budget_npr: p.budget,
      allocated_npr: p.spent,
      remaining_npr: p.remaining,
      items: p.lines.slice(0, 8).map((l) => ({
        name: l.product.name,
        quantity: l.quantity,
        cost_npr: l.cost,
      })),
    };
  } catch {
    smartBuy10k = null;
  }
  return {
    shop_name: w.shop.name,
    currency: "NPR",
    active_products: activeProducts(w).length,
    inventory_value_npr: inventoryValue(w.products),
    revenue_today_npr: revenue(w.sales, 1),
    revenue_7_days_npr: revenue(w.sales, 7),
    revenue_30_days_npr: revenue(w.sales, 30),
    low_stock_count: low.length,
    low_stock_items: low.slice(0, 15),
    top_products_30_days: top,
    outstanding_udhaaro_npr: totalCredit(w),
    sample_smartbuy_plan_npr_10000: smartBuy10k,
  };
}
const prompts = [
  {
    icon: ShoppingCart,
    label: "Plan with NPR 10,000",
    q: "What should I buy with NPR 10,000?",
  },
  {
    icon: PackageSearch,
    label: "Check low stock",
    q: "Which products are low in stock?",
  },
  {
    icon: TrendingUp,
    label: "Top-selling products",
    q: "What are my top-selling products?",
  },
  {
    icon: WalletCards,
    label: "Udhaaro balance",
    q: "What is my outstanding Udhaaro balance?",
  },
];
export default function Assistant() {
  const { workspace: w } = useWorkspace();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const tail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length || loading)
      tail.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);
  const send = async (q: string) => {
    const text = q.trim();
    if (!text || loading) return;
    const history = messages.slice(-12).map((m) => ({
      role: m.role,
      text: m.text.slice(0, 12000),
    }));
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const response = await askDemoGemini(text, buildDemoContext(w), history);
      setMessages((m) => [...m, { role: "assistant", text: response.insights }]);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "AI service temporarily unavailable.",
      );
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="stack">
      <PageHeading
        eyebrow="YOUR RETAIL COPILOT"
        title="Vyntex Assistant"
        subtitle="Ask practical questions about the data in your workspace."
        actions={
          <Button
            variant="secondary"
            icon={<Trash2 size={16} />}
            onClick={() => {
              setMessages([]);
              setError("");
            }}
            disabled={!messages.length || loading}
          >
            Clear chat
          </Button>
        }
      />
      <Notice>
        Connected to Google Gemini through your Django backend using this demo
        workspace's sample data.
      </Notice>
      {error && (
        <Notice tone="warning">
          {error}
        </Notice>
      )}
      <Panel className="assistant-panel">
        <div className="chat-area">
          {!messages.length ? (
            <div className="chat-welcome">
              <div className="assistant-orb">
                <Sparkles size={33} />
              </div>
              <h2>What can I help you with?</h2>
              <p>Start with a question about your shop.</p>
              <div className="prompt-grid">
                {prompts.map((p) => (
                  <button key={p.label} disabled={loading} onClick={() => send(p.q)}>
                    <p.icon size={22} />
                    <strong>{p.label}</strong>
                    <span>{p.q}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <motion.div
                initial={{ opacity: 0, y: 7 }}
                animate={{ opacity: 1, y: 0 }}
                key={i}
                className={"message message-" + m.role}
              >
                <span className="chat-avatar">
                  {m.role === "assistant" ? (
                    <Sparkles size={18} />
                  ) : (
                    w.shop.owner.slice(0, 1)
                  )}
                </span>
                <div>
                  <small>
                    {m.role === "assistant" ? "Vyntex AI · Google Gemini" : "You"}
                  </small>
                  <p>{m.text}</p>
                </div>
              </motion.div>
            ))
          )}
          {loading && (
            <div className="message message-assistant">
              <span className="chat-avatar">
                <Loader2 size={18} />
              </span>
              <div>
                <small>Vyntex AI · Google Gemini</small>
                <p>Thinking…</p>
              </div>
            </div>
          )}
          <div ref={tail} />
        </div>
        <form
          className="chat-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <input
            value={input}
            maxLength={2000}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Ask the assistant"
            placeholder="Ask about your shop…"
          />
          <Button
            type="submit"
            aria-label="Send message"
            disabled={!input.trim() || loading}
            icon={loading ? <Loader2 size={19} /> : <Send size={19} />}
          />
        </form>
      </Panel>
    </div>
  );
}
