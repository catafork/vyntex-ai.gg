import { LocalText } from "../lib/ne";
import { useSearchParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  UsersRound,
  Plus,
  WalletCards,
  Pencil,
  CheckCircle2,
  ArrowUpRight,
  CircleDollarSign,
  History,
  Download,
  UserRound,
  ArrowDownLeft,
  HandCoins,
  MessageSquare,
  Wallet,
  Phone,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
import {
  addCreditEntry,
  balanceFor,
  downloadCsv,
  fmtDate,
  id,
  npr,
  totalCredit,
} from "../lib/domain";
import type { CreditEntry, Customer } from "../lib/types";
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
export function Customers() {
  const { workspace: w, update, notify } = useWorkspace();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  useEffect(() => {
    setQ(params.get("q") || "");
  }, [params]);
  const [editor, setEditor] = useState<Customer | null>(null);
  const [detail, setDetail] = useState<Customer | null>(null);
  const rows = w.customers.filter((c) =>
    [c.name, c.phone, c.note].join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="CUSTOMER RELATIONSHIPS"
        title="Customers"
        subtitle="Keep customer records and outstanding credit organized."
        actions={
          <Button
            icon={<Plus size={18} />}
            onClick={() =>
              setEditor({ id: id(), name: "", phone: "", note: "" })
            }
          >
            Add customer
          </Button>
        }
      />
      <div className="stats-grid stats-three">
        <StatCard
          label="Customer records"
          value={String(w.customers.length)}
          detail="Local workspace"
          icon={<UsersRound size={20} />}
        />
        <StatCard
          label="Outstanding credit"
          value={npr(totalCredit(w))}
          detail="All customers"
          icon={<WalletCards size={19} />}
          tone="amber"
        />
        <StatCard
          label="Customers with balance"
          value={String(
            w.customers.filter((c) => balanceFor(w, c.id) > 0).length,
          )}
          detail="Credit to be collected"
          icon={<CircleDollarSign size={20} />}
          tone="violet"
        />
      </div>
      <Panel>
        <PanelHeading
          title="Customer directory"
          subtitle={rows.length + " customers"}
          action={
            <Link className="text-link" to="/app/udhaaro">
              Open Udhaaro <ArrowUpRight size={16} />
            </Link>
          }
        />
        <div className="table-toolbar">
          <SearchInput
            value={q}
            onChange={setQ}
            placeholder="Search customers…"
          />
        </div>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th><LocalText text='Name'/></th>
                  <th>Contact</th>
                  <th><LocalText text='Note'/></th>
                  <th className="numeric">Outstanding balance</th>
                  <th className="align-right"><LocalText text='Actions'/></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="table-product">
                        <div className="customer-avatar">
                          {c.name
                            .split(" ")
                            .map((x) => x[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <strong>{c.name}</strong>
                      </div>
                    </td>
                    <td>{c.phone || "Not provided"}</td>
                    <td>{c.note || "—"}</td>
                    <td className="numeric">
                      <strong>{npr(balanceFor(w, c.id))}</strong>
                    </td>
                    <td>
                      <div className="table-actions">
                        <button
                          className="icon-btn"
                          aria-label={"View " + c.name}
                          title="View customer"
                          onClick={() => setDetail(c)}
                        >
                          <History size={17} />
                        </button>
                        <button
                          className="icon-btn"
                          aria-label={"Edit " + c.name}
                          onClick={() => setEditor({ ...c })}
                        >
                          <Pencil size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No customer records"
            description="Add customers for credit sales and repayments."
            action={
              <Button
                icon={<Plus size={17} />}
                onClick={() =>
                  setEditor({ id: id(), name: "", phone: "", note: "" })
                }
              >
                Add customer
              </Button>
            }
          />
        )}
      </Panel>
      {editor && (
        <Modal
          title={
            w.customers.some((c) => c.id === editor.id)
              ? "Edit customer"
              : "Add customer"
          }
          subtitle="Add only information necessary for your demo."
          onClose={() => setEditor(null)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!editor.name.trim()) return;
              const p = {
                ...editor,
                name: editor.name.trim(),
                phone: editor.phone.trim(),
                note: editor.note.trim(),
              };
              update((o) => ({
                ...o,
                customers: o.customers.some((c) => c.id === p.id)
                  ? o.customers.map((c) => (c.id === p.id ? p : c))
                  : [p, ...o.customers],
              }));
              notify("Customer saved.");
              setEditor(null);
            }}
          >
            <Field label="Full name">
              <Input
                required
                maxLength={70}
                value={editor.name}
                onChange={(e) =>
                  setEditor((p) => (p ? { ...p, name: e.target.value } : p))
                }
                placeholder="Customer name"
              />
            </Field>
            <Field label="Phone (optional)">
              <Input
                type="tel"
                maxLength={30}
                value={editor.phone}
                onChange={(e) =>
                  setEditor((p) => (p ? { ...p, phone: e.target.value } : p))
                }
                placeholder="Phone number"
              />
            </Field>
            <Field label="Note">
              <Input
                maxLength={120}
                value={editor.note}
                onChange={(e) =>
                  setEditor((p) => (p ? { ...p, note: e.target.value } : p))
                }
                placeholder="Optional note"
              />
            </Field>
            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setEditor(null)}
              >
                Cancel
              </Button>
              <Button type="submit" icon={<CheckCircle2 size={17} />}>
                Save customer
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {detail && (
        <Modal
          title={detail.name}
          subtitle="Customer credit summary"
          onClose={() => setDetail(null)}
        >
          <div className="sale-total">
            <span>Outstanding balance</span>
            <strong>{npr(balanceFor(w, detail.id))}</strong>
          </div>
          <div className="detail-list">
            {w.credit
              .filter((c) => c.customerId === detail.id)
              .map((c) => (
                <div key={c.id}>
                  <span>
                    {c.note}
                    <small>
                      {fmtDate(c.date)} · {c.kind}
                    </small>
                  </span>
                  <strong
                    className={
                      c.kind === "credit" ? "text-amber" : "text-green"
                    }
                  >
                    {c.kind === "credit" ? "+" : "−"}
                    {npr(c.amount)}
                  </strong>
                </div>
              ))}
          </div>
          <div className="modal-actions">
            <Link className="btn btn-primary" to="/app/udhaaro">
              Manage Udhaaro <ArrowUpRight size={17} />
            </Link>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Udhaaro() {
  const { workspace: w, update, notify } = useWorkspace();
  const [customer, setCustomer] = useState("");
  const [kind, setKind] = useState<CreditEntry["kind"]>("payment");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const balances = w.customers
    .map((c) => ({ c, balance: balanceFor(w, c.id) }))
    .sort((a, b) => b.balance - a.balance);
  const rows = w.credit.filter(
    (c) => filter === "all" || c.customerId === filter,
  );
  function begin(k: CreditEntry["kind"], c = "") {
    setKind(k);
    setCustomer(c);
    setAmount("");
    setNote("");
    setOpen(true);
  }
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (
      update((o) => addCreditEntry(o, customer, kind, Number(amount), note))
    ) {
      notify(kind === "payment" ? "Repayment recorded." : "Credit recorded.");
      setOpen(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="LOCAL RETAIL"
        title="Digital Udhaaro"
        subtitle="Track credit sales and repayments without losing the customer ledger."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Plus size={17} />}
              onClick={() => begin("credit")}
            >
              Record credit
            </Button>
            <Button
              icon={<ArrowDownLeft size={18} />}
              onClick={() => begin("payment")}
            >
              Record repayment
            </Button>
          </>
        }
      />
      <div className="stats-grid stats-three">
        <StatCard
          label="Outstanding credit"
          value={npr(totalCredit(w))}
          detail="All active customer balances"
          icon={<WalletCards size={20} />}
          tone="amber"
        />
        <StatCard
          label="Total repayments"
          value={npr(
            w.credit
              .filter((c) => c.kind === "payment")
              .reduce((n, c) => n + c.amount, 0),
          )}
          detail="Recorded repayments"
          icon={<HandCoins size={19} />}
          tone="green"
        />
        <StatCard
          label="Customers with balance"
          value={String(balances.filter((x) => x.balance > 0).length)}
          detail="Outstanding customer accounts"
          icon={<UsersRound size={19} />}
          tone="violet"
        />
      </div>
      <div className="two-col">
        <Panel>
          <PanelHeading
            title="Customer balances"
            subtitle="Sorted by outstanding credit"
            action={
              <Link className="text-link" to="/app/customers">
                Customers <ArrowUpRight size={15} />
              </Link>
            }
          />
          {balances.length ? (
            <div className="balance-list">
              {balances.map(({ c, balance }) => (
                <div className="balance-row" key={c.id}>
                  <div className="customer-avatar">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <strong>{c.name}</strong>
                    <small>{balance > 0 ? "Outstanding" : "Settled"}</small>
                  </div>
                  <strong>{npr(balance)}</strong>
                  <Button
                    variant="secondary"
                    disabled={balance <= 0}
                    onClick={() => begin("payment", c.id)}
                  >
                    Pay
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No customers"
              description="Create customers before tracking credit."
              action={
                <Link to="/app/customers" className="btn btn-primary">
                  Add customer
                </Link>
              }
            />
          )}
        </Panel>
        <Panel>
          <PanelHeading
            title="Credit overview"
            subtitle="Balances are calculated from credit and repayment entries"
          />
          <div className="credit-hero">
            <WalletCards size={38} />
            <span>Current outstanding balance</span>
            <strong>{npr(totalCredit(w))}</strong>
            <p>
              Record a credit sale in Sales, or add a manual credit entry for a
              customer. Each repayment reduces the balance.
            </p>
            <Notice>
              Demo records stay inside this browser. The Django backend will
              later authorize and persist credit transactions.
            </Notice>
          </div>
        </Panel>
      </div>
      <Panel>
        <PanelHeading
          title="Credit transaction history"
          action={
            <Button
              variant="secondary"
              icon={<Download size={16} />}
              onClick={() =>
                downloadCsv("vyntex-udhaaro.csv", [
                  ["Customer", "Date", "Type", "Amount NPR", "Note"],
                  ...rows.map((x) => [
                    w.customers.find((c) => c.id === x.customerId)?.name || "",
                    x.date,
                    x.kind,
                    x.amount,
                    x.note,
                  ]),
                ])
              }
            >
              Export
            </Button>
          }
        />
        <div className="table-toolbar">
          <Select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Customer filter"
          >
            <option value="all">All customers</option>
            {w.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </div>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th><LocalText text='Customer'/></th>
                  <th><LocalText text='Date'/></th>
                  <th>Type</th>
                  <th>Reference</th>
                  <th className="numeric"><LocalText text='Amount'/></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <strong>
                        {w.customers.find((c) => c.id === x.customerId)?.name ||
                          "Customer"}
                      </strong>
                    </td>
                    <td>{fmtDate(x.date)}</td>
                    <td>
                      <Badge tone={x.kind === "credit" ? "amber" : "green"}>
                        {x.kind === "credit" ? "Credit" : "Repayment"}
                      </Badge>
                    </td>
                    <td>{x.note}</td>
                    <td
                      className={
                        "numeric " +
                        (x.kind === "credit" ? "text-amber" : "text-green")
                      }
                    >
                      {x.kind === "credit" ? "+" : "−"}
                      {npr(x.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No credit transactions"
            description="Record a credit transaction or repayment to get started."
          />
        )}
      </Panel>
      {open && (
        <Modal
          title={
            kind === "credit" ? "Record customer credit" : "Record repayment"
          }
          subtitle="Amounts update the local customer ledger."
          onClose={() => setOpen(false)}
        >
          <form className="stack" onSubmit={submit}>
            <Field label="Customer">
              <Select
                required
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
              >
                <option value="">Choose customer</option>
                {w.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {npr(balanceFor(w, c.id))} due
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Amount (NPR)">
              <Input
                type="number"
                required
                min=".01"
                step=".01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
              />
            </Field>
            <Field label="Reference / note">
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional note"
                maxLength={120}
              />
            </Field>
            {kind === "payment" && customer && (
              <Notice>
                Remaining balance: {npr(balanceFor(w, customer))}. Repayment
                cannot exceed this amount.
              </Notice>
            )}
            <div className="modal-actions">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" icon={<CheckCircle2 size={17} />}>
                Record {kind === "payment" ? "repayment" : "credit"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
