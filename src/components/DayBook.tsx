import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Download,
  ReceiptText,
  Banknote,
  Smartphone,
  WalletCards,
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  dateKey,
  daysAgo,
  npr,
  downloadCsv,
  paisa,
  rupees,
} from "../lib/domain";
import { useWorkspace } from "../lib/store";
import { Modal, Button } from "./ui";

export default function DayBook() {
  const { workspace: w } = useWorkspace();
  const [day, setDay] = useState(dateKey(new Date()));
  const [open, setOpen] = useState(false);
  const date = new Date(day + "T12:00:00");
  const sales = w.sales.filter((s) => dateKey(new Date(s.date)) === day);
  const payments = w.credit.filter(
    (x) => x.kind === "payment" && dateKey(new Date(x.date)) === day,
  );
  const received = payments.reduce((sum, p) => sum + paisa(p.amount), 0);
  const invoices = w.purchases.filter((p) => dateKey(new Date(p.date)) === day);
  const purchases = invoices.reduce((sum, p) => sum + paisa(p.total), 0);
  const total = sales.reduce((sum, s) => sum + paisa(s.total), 0);
  const rows = (
    [
      { label: "Cash", method: "cash", color: "#67e6c5", icon: Banknote },
      {
        label: "Digital",
        method: "digital",
        color: "#9c8aff",
        icon: Smartphone,
      },
      {
        label: "Credit",
        method: "credit",
        color: "#ffb77f",
        icon: WalletCards,
      },
    ] as const
  ).map((r) => {
    const data = sales.filter((s) => s.payment === r.method);
    const value = data.reduce((sum, s) => sum + paisa(s.total), 0);
    return {
      ...r,
      count: data.length,
      value,
      percent: total ? (value * 100) / total : 0,
    };
  });
  const money = (x: number) => npr(rupees(x), 2);
  const exportReport = () =>
    downloadCsv("daybook-" + day + ".csv", [
      ["Date", "Type", "Transactions", "Amount NPR"],
      ...rows.map((r) => [day, r.label + " sales", r.count, rupees(r.value)]),
      [day, "Total sales", sales.length, rupees(total)],
      [day, "Credit repayments", payments.length, rupees(received)],
      [day, "Purchase invoices", invoices.length, rupees(purchases)],
    ]);
  return (
    <>
      <button
        className="btn btn-secondary"
        onClick={() => {
          setDay(dateKey(new Date()));
          setOpen(true);
        }}
      >
        <CalendarDays size={17} />
        Day book
      </button>
      {open && (
        <Modal
          title="Daily shop report"
          subtitle={w.shop.name + (w.fixture ? " · Sample data" : "")}
          onClose={() => setOpen(false)}
        >
          <div className="db-date">
            <button
              className="icon-btn"
              aria-label="Previous day"
              onClick={() => setDay(dateKey(daysAgo(1, date)))}
            >
              <ArrowLeft size={18} />
            </button>
            <input
              type="date"
              className="input"
              aria-label="Report date"
              value={day}
              max={dateKey(new Date())}
              onChange={(e) => {
                if (e.target.value && e.target.validity.valid)
                  setDay(e.target.value);
              }}
            />
            <button
              className="icon-btn"
              disabled={day >= dateKey(new Date())}
              aria-label="Next day"
              onClick={() => setDay(dateKey(daysAgo(-1, date)))}
            >
              <ArrowRight size={18} />
            </button>
          </div>
          <div className="db-total">
            <span>Gross sales · {sales.length} transactions</span>
            <strong>{money(total)}</strong>
            <div className="db-meter">
              {rows.map((r) => (
                <motion.span
                  key={r.method}
                  initial={{ width: 0 }}
                  animate={{ width: r.percent + "%" }}
                  style={{ background: r.color }}
                />
              ))}
            </div>
            {rows.map((r) => (
              <div className="db-line" key={r.method}>
                <r.icon color={r.color} size={18} />
                <span>
                  {r.label} sales ({r.count})
                </span>
                <b>{money(r.value)}</b>
              </div>
            ))}
          </div>
          <div className="db-line">
            <span>Credit repayments</span>
            <b>{money(received)}</b>
          </div>
          <div className="db-line">
            <span>Purchase invoices</span>
            <b>{money(purchases)}</b>
          </div>
          <p className="db-note">
            Sales include credit. Repayments and purchases are shown separately.
          </p>
          <div className="modal-actions">
            <Link to="/app/sales" className="btn btn-secondary">
              <ReceiptText size={16} />
              Sales
            </Link>
            <Button onClick={exportReport} icon={<Download size={16} />}>
              Export CSV
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
