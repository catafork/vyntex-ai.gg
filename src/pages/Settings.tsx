import { useState } from "react";
import {
  Settings2,
  Download,
  RefreshCw,
  Save,
  Database,
  Trash2,
} from "lucide-react";
import {
  PageHeading,
  Panel,
  PanelHeading,
  Field,
  Input,
  Select,
  Button,
  Badge,
  Notice,
  Modal,
} from "../components/ui";
import { useWorkspace } from "../lib/store";
import { seedWorkspace, emptyWorkspace } from "../lib/demo";
import type { Language } from "../lib/types";
export default function Settings() {
  const { workspace: w, update, replace, notify } = useWorkspace();
  const [name, setName] = useState(w.shop.name);
  const [owner, setOwner] = useState(w.shop.owner);
  const [language, setLanguage] = useState<Language>(w.shop.language);
  const [confirm, setConfirm] = useState<"sample" | "empty" | null>(null);
  const exportData = () => {
    const blob = new Blob([JSON.stringify(w, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vyntex-workspace.json";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="stack">
      <PageHeading
        eyebrow="WORKSPACE PREFERENCES"
        title="Settings"
        subtitle="Manage your shop profile, language and local demo data."
      />
      <div className="two-col">
        <Panel>
          <PanelHeading
            title="Shop profile"
            subtitle="Personalize this workspace."
          />
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                update((old) => ({
                  ...old,
                  shop: {
                    ...old.shop,
                    name: name.trim(),
                    owner: owner.trim(),
                    language,
                  },
                }))
              )
                notify("Shop profile saved.");
            }}
          >
            <Field label="Shop name">
              <Input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </Field>
            <Field label="Owner name">
              <Input
                required
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
              />
            </Field>
            <Field
              label="Language"
              hint="Navigation and welcome message are partially localized. Business forms remain in English."
            >
              <Select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
              >
                <option value="en">English</option>
                <option value="ne">नेपाली</option>
                <option value="roman">Roman Nepali</option>
              </Select>
            </Field>
            <Field label="Currency">
              <Input value="NPR — Nepalese rupee" readOnly />
            </Field>
            <Button type="submit" icon={<Save size={17} />}>
              Save preferences
            </Button>
          </form>
        </Panel>
        <Panel>
          <PanelHeading
            title="Data & integration"
            subtitle="Frontend environment"
            action={<Badge tone="amber">Local only</Badge>}
          />
          <div className="settings-status">
            <Database size={24} />
            <div>
              <strong>Browser storage</strong>
              <p>
                {w.fixture ? "Fictional sample data" : "Local blank workspace"}{" "}
                · {w.products.length} product records
              </p>
            </div>
          </div>
          <Notice>
            Authentication, Django, database sync, OCR and AI integrations are
            not connected. Avoid storing sensitive real customer information in
            this demo.
          </Notice>
          <div className="settings-buttons">
            <Button
              variant="secondary"
              icon={<Download size={17} />}
              onClick={exportData}
            >
              Export workspace JSON
            </Button>
            <Button
              variant="secondary"
              icon={<RefreshCw size={17} />}
              onClick={() => setConfirm("sample")}
            >
              Restore sample data
            </Button>
            <Button
              variant="danger"
              icon={<Trash2 size={17} />}
              onClick={() => setConfirm("empty")}
            >
              Clear workspace data
            </Button>
          </div>
        </Panel>
      </div>
      {confirm && (
        <Modal
          title={
            confirm === "sample"
              ? "Restore sample data?"
              : "Clear all workspace data?"
          }
          subtitle="This replaces existing local records. Export a backup first if you need them."
          onClose={() => setConfirm(null)}
        >
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const next =
                  confirm === "sample"
                    ? seedWorkspace()
                    : emptyWorkspace(w.shop.owner, w.shop.name);
                replace(next);
                setName(next.shop.name);
                setOwner(next.shop.owner);
                setLanguage(next.shop.language);
                setConfirm(null);
                notify("Workspace replaced.");
              }}
            >
              Confirm replacement
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
