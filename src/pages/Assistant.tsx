import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Send,
  Trash2,
  PackageSearch,
  WalletCards,
  TrendingUp,
  ShoppingCart,
} from "lucide-react";
import { motion } from "framer-motion";
import { PageHeading, Panel, Button, Notice } from "../components/ui";
import { useWorkspace } from "../lib/store";
import {
  buildSmartBuyPlan,
  lowStock,
  topProducts,
  totalCredit,
  revenue,
  npr,
  inventoryValue,
  activeProducts,
} from "../lib/domain";
import type { Workspace } from "../lib/types";
type Message = { role: "user" | "assistant"; text: string };
function answer(q: string, w: Workspace) {
  const s = q.toLowerCase();
  if (/buy|budget|restock|purchase/.test(s)) {
    const m = s.match(/\b(\d[\d,]*(?:\.\d+)?)\b/);
    const budget = m ? Number(m[1].replaceAll(",", "")) : 10000;
    try {
      const p = buildSmartBuyPlan(w, budget, 14);
      return (
        "With " +
        npr(p.budget) +
        " and a 14-day target, the calculated plan allocates " +
        npr(p.spent, 2) +
        " and leaves " +
        npr(p.remaining, 2) +
        ".\n\n" +
        (p.lines.length
          ? p.lines
              .slice(0, 6)
              .map(
                (l) =>
                  "• " +
                  l.product.name +
                  " — " +
                  l.quantity +
                  " units (" +
                  npr(l.cost) +
                  ")",
              )
              .join("\n")
          : "No eligible items in the current budget.") +
        "\n\nOpen SmartBuy for the full plan and reasoning."
      );
    } catch {
      return "Please enter a positive budget in NPR.";
    }
  }
  if (/stock|inventory|low/.test(s)) {
    const l = lowStock(w);
    return l.length
      ? "These " +
          l.length +
          " items are at or below their configured minimum:\n\n" +
          l
            .map(
              (p) =>
                "• " +
                p.name +
                " — " +
                p.stock +
                " in stock / " +
                p.minStock +
                " minimum",
            )
            .join("\n")
      : "All active products are above their minimum thresholds.";
  }
  if (/credit|udhaaro|debt|balance/.test(s))
    return (
      "The current recorded outstanding Udhaaro balance is " +
      npr(totalCredit(w), 2) +
      ". Open the Udhaaro page to see individual customer balances and record payments."
    );
  if (/slow|least/.test(s)) {
    const t = topProducts(w).slice().reverse().slice(0, 5);
    return t.length
      ? "Lowest recorded units sold over the last 30 days:\n\n" +
          t
            .map((x) => "• " + x.product.name + " — " + x.units + " units")
            .join("\n")
      : "No active products to analyze.";
  }
  if (/summary|overview|business/.test(s))
    return (
      "Business summary from your workspace:\n\n• Active products: " +
      activeProducts(w).length +
      "\n• Inventory value: " +
      npr(inventoryValue(w.products)) +
      "\n• 7-day revenue: " +
      npr(revenue(w.sales, 7)) +
      "\n• Low-stock products: " +
      lowStock(w).length +
      "\n• Outstanding Udhaaro: " +
      npr(totalCredit(w)) +
      "."
    );
  if (/best|popular|top|selling|demand/.test(s)) {
    const t = topProducts(w)
      .filter((x) => x.units > 0)
      .slice(0, 5);
    return t.length
      ? "Top products by units sold over the last 30 days:\n\n" +
          t
            .map((x) => "• " + x.product.name + " — " + x.units + " units")
            .join("\n")
      : "There are no product sales in the last 30 days.";
  }
  if (/sale|revenue|income|performance/.test(s))
    return (
      "Recorded revenue is " +
      npr(revenue(w.sales, 1), 2) +
      " today, " +
      npr(revenue(w.sales, 7), 2) +
      " over 7 days and " +
      npr(revenue(w.sales, 30), 2) +
      " over 30 days. These amounts include recorded credit sales, so revenue is not the same as cash collected."
    );
  return "I can answer demo questions about low stock, purchasing budgets, recorded sales, top products and Udhaaro. Try “What should I buy with NPR 10,000?” or “Which products are low in stock?”";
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
  const tail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (messages.length)
      tail.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);
  const send = (q: string) => {
    if (!q.trim()) return;
    setMessages((m) => [
      ...m,
      { role: "user", text: q.trim() },
      { role: "assistant", text: answer(q, w) },
    ]);
    setInput("");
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
            onClick={() => setMessages([])}
            disabled={!messages.length}
          >
            Clear chat
          </Button>
        }
      />
      <Notice>
        Local demo assistant: answers supported questions using workspace
        calculations. Claude and conversational AI are not connected yet.
      </Notice>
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
                  <button key={p.label} onClick={() => send(p.q)}>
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
                    {m.role === "assistant" ? "Vyntex · Local demo" : "You"}
                  </small>
                  <p>{m.text}</p>
                </div>
              </motion.div>
            ))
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
            onChange={(e) => setInput(e.target.value)}
            aria-label="Ask the assistant"
            placeholder="Ask about your shop…"
          />
          <Button
            type="submit"
            aria-label="Send message"
            disabled={!input.trim()}
            icon={<Send size={19} />}
          />
        </form>
      </Panel>
    </div>
  );
}
