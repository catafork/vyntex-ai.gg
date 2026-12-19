import { LocalText } from "../lib/ne";
import { useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  FileImage,
  UploadCloud,
  Plus,
  Trash2,
  Check,
  ScanLine,
  ReceiptText,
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
  Empty,
} from "../components/ui";
import { useWorkspace } from "../lib/store";
import { activeProducts, recordPurchase, npr, fmtDate } from "../lib/domain";
import type { PurchaseLine } from "../lib/types";
export default function Invoices() {
  const { workspace: w, update, notify } = useWorkspace();
  const products = activeProducts(w);
  const [preview, setPreview] = useState("");
  const [fileName, setFileName] = useState("");
  const [supplier, setSupplier] = useState("");
  const [reference, setReference] = useState("");
  const loc = useLocation();
  const navigate = useNavigate();
  const [draft, setDraft] = useState(Boolean(loc.state?.draft));
  const [lines, setLines] = useState<PurchaseLine[]>(
    () => loc.state?.draft || [],
  );
  useEffect(() => {
    if (loc.state?.draft)
      navigate(loc.pathname, { replace: true, state: null });
  }, [loc.key]);
  const [verified, setVerified] = useState(false);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const load = (f: File | undefined) => {
    if (!f) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
      f.size > 10 * 1024 * 1024
    ) {
      notify("Choose a JPG, PNG or WebP image up to 10 MB.", "error");
      return;
    }
    setPreview(URL.createObjectURL(f));
    setFileName(f.name);
    setVerified(false);
  };
  const add = () => {
    if (products.length)
      setLines((l) => [
        ...l,
        {
          productId: products[0].id,
          quantity: 1,
          unitCost: products[0].purchasePrice,
        },
      ]);
    setVerified(false);
  };
  const edit = (i: number, patch: Partial<PurchaseLine>) => {
    setLines((l) => l.map((x, j) => (i === j ? { ...x, ...patch } : x)));
    setVerified(false);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verified) return;
    if (update((old) => recordPurchase(old, supplier, reference, lines))) {
      notify(
        "Invoice recorded. Inventory quantities and purchase costs updated.",
      );
      setDraft(false);
      setSupplier("");
      setReference("");
      setLines([]);
      setVerified(false);
      setPreview("");
      setFileName("");
      setVerified(false);
    }
  };
  return (
    <div className="stack">
      <PageHeading
        eyebrow="PURCHASING WORKFLOW"
        title="Invoice review"
        subtitle="Upload a supplier invoice, review its line items and update your inventory."
      />
      <Notice>
        {draft
          ? "SmartBuy filled the order below. Check it against the actual delivery. Stock changes only after confirmation."
          : "Preview an invoice here and enter the items manually. Images stay in your browser."}
      </Notice>
      <div className="invoice-layout">
        <Panel>
          <PanelHeading
            title="Invoice image"
            subtitle="JPG, PNG or WebP · up to 10 MB"
          />
          <label
            className="upload-zone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              load(e.dataTransfer.files[0]);
            }}
          >
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                load(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {preview ? (
              <img src={preview} alt="Uploaded supplier invoice preview" />
            ) : (
              <>
                <UploadCloud size={38} />
                <strong>Drop your invoice here</strong>
                <span>or click to choose an image</span>
              </>
            )}
          </label>
          {fileName && (
            <div className="uploaded-file">
              <FileImage size={18} />
              {fileName}
              <button
                type="button"
                className="icon-btn"
                aria-label="Remove image"
                onClick={() => {
                  setPreview("");
                  setFileName("");
                  setVerified(false);
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
          )}
        </Panel>
        <Panel>
          <PanelHeading
            title="Review line items"
            subtitle="Enter the verified supplier invoice information."
          />
          <form className="stack" onSubmit={submit}>
            <div className="form-grid">
              <Field label="Supplier">
                <Input
                  required
                  value={supplier}
                  onChange={(e) => {
                    setSupplier(e.target.value);
                    setVerified(false);
                  }}
                  placeholder="Supplier name"
                />
              </Field>
              <Field label="Invoice reference">
                <Input
                  required
                  value={reference}
                  onChange={(e) => {
                    setReference(e.target.value);
                    setVerified(false);
                  }}
                  placeholder="INV-001"
                />
              </Field>
            </div>
            <div className="invoice-lines">
              {lines.map((l, i) => (
                <div className="invoice-line" key={i}>
                  <Field label="Product">
                    <Select
                      value={l.productId}
                      onChange={(e) =>
                        edit(i, {
                          productId: e.target.value,
                          unitCost:
                            products.find((p) => p.id === e.target.value)
                              ?.purchasePrice || 0,
                        })
                      }
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Qty">
                    <Input
                      type="number"
                      required
                      min={1}
                      value={l.quantity || ""}
                      onChange={(e) =>
                        edit(i, { quantity: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <Field label="Unit cost">
                    <Input
                      type="number"
                      required
                      min=".01"
                      step=".01"
                      value={l.unitCost || ""}
                      onChange={(e) =>
                        edit(i, { unitCost: Number(e.target.value) })
                      }
                    />
                  </Field>
                  <button
                    className="icon-btn danger-icon"
                    type="button"
                    aria-label="Remove line"
                    onClick={() => {
                      setLines((x) => x.filter((_, j) => j !== i));
                      setVerified(false);
                    }}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
            <Button
              variant="secondary"
              type="button"
              onClick={add}
              disabled={!products.length}
              icon={<Plus size={17} />}
            >
              Add invoice item
            </Button>
            {!products.length && (
              <Notice tone="warning">Add products in Inventory first.</Notice>
            )}
            <div className="sale-total">
              <span>Invoice total</span>
              <strong>
                {npr(
                  lines.reduce((sum, l) => sum + l.quantity * l.unitCost, 0),
                  2,
                )}
              </strong>
            </div>
            <label className="check-row">
              <input
                type="checkbox"
                required
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
              />{" "}
              I've verified all quantities and purchase prices against the
              invoice.
            </label>
            <Button
              type="submit"
              disabled={!lines.length || !verified}
              icon={<Check size={18} />}
            >
              Confirm and update inventory
            </Button>
          </form>
        </Panel>
      </div>
      <Panel>
        <PanelHeading
          title="Recorded invoices"
          subtitle="Verified purchases added to this workspace."
        />
        {w.purchases.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th><LocalText text='Supplier'/></th>
                  <th><LocalText text='Date'/></th>
                  <th>Units</th>
                  <th><LocalText text='Total'/></th>
                </tr>
              </thead>
              <tbody>
                {w.purchases.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.reference}</strong>
                    </td>
                    <td>{p.supplier}</td>
                    <td>{fmtDate(p.date)}</td>
                    <td>{p.lines.reduce((n, l) => n + l.quantity, 0)}</td>
                    <td>{npr(p.total, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            icon={<ReceiptText size={29} />}
            title="No invoices recorded"
            description="Complete the review above to record your first purchase."
          />
        )}
      </Panel>
    </div>
  );
}
