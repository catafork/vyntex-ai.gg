import { LocalText as NepaliText, useNepali } from "../lib/ne";
import {
  useEffect,
  useId,
  Children,
  isValidElement,
  cloneElement,
  type ReactElement,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  CircleCheck,
  AlertTriangle,
  Info,
  PackageOpen,
  ChevronDown,
  Loader2,
  Search,
} from "lucide-react";
import { useWorkspace } from "../lib/store";
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <img
        className="vx-mark"
        src="/favicon.svg"
        width="39"
        height="36"
        alt=""
      />
      {!compact && (
        <div className="brand-word">
          VYNTEX<span> AI</span>
        </div>
      )}
    </div>
  );
}
export function Button({
  children,
  variant = "primary",
  icon,
  loading,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: ReactNode;
  loading?: boolean;
}) {
  return (
    <button
      className={"btn btn-" + variant + " " + className}
      {...props}
      disabled={props.disabled || loading}
    >
      {loading ? <Loader2 size={17} className="spin" /> : icon}
      {typeof children === "string" ? <NepaliText text={children}/> : children}
    </button>
  );
}
export function Panel({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section className={"panel " + className} id={id}>
      {children}
    </section>
  );
}
export function PanelHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="panel-heading">
      <div>
        <h2>{<NepaliText text={title}/> }</h2>
        {subtitle && <p><NepaliText text={subtitle}/></p>}
      </div>
      {action}
    </div>
  );
}
export function PageHeading({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <motion.div
      className="page-heading"
      initial={{ opacity: 0, y: 9 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <div>
        {eyebrow && <div className="eyebrow"><NepaliText text={eyebrow}/></div>}
        <h1>{<NepaliText text={title}/> }</h1>
        {subtitle && <p><NepaliText text={subtitle}/></p>}
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </motion.div>
  );
}
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const fieldId = useId();
  const elements = Children.toArray(children);
  const control = elements.find((c) => isValidElement(c) && c.type !== "small");
  const actualId = isValidElement(control)
    ? (control.props as { id?: string }).id || fieldId
    : fieldId;
  return (
    <div className="field">
      <label htmlFor={actualId}>{<NepaliText text={label}/> }</label>
      {elements.map((c) =>
        c === control && isValidElement(c)
          ? cloneElement(c as ReactElement<{ id?: string }>, { id: actualId })
          : c,
      )}
      {hint && <small><NepaliText text={hint}/></small>}
    </div>
  );
}
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const tr=useNepali();
  return <input {...props} placeholder={props.placeholder?tr(props.placeholder):undefined} className={"input " + (props.className || "")} />;
}
export function Select({
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="select-wrap">
      <select {...props} className={"input " + (props.className || "")}>
        {children}
      </select>
      <ChevronDown size={15} className="select-arrow" />
    </div>
  );
}
export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
}: {
  value: string;
  onChange: (s: string) => void;
  placeholder?: string;
}) {
  const tr=useNepali();
  return (
    <div className="search-input">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={tr(placeholder)}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button
          aria-label="Clear search"
          type="button"
          onClick={() => onChange("")}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}
export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "blue" | "green" | "amber" | "red" | "violet";
}) {
  return (
    <span className={"badge badge-" + tone}>
      <span className="badge-dot" />
      {children}
    </span>
  );
}
export function Empty({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon ?? <PackageOpen size={29} />}</div>
      <h3>{<NepaliText text={title}/> }</h3>
      <p><NepaliText text={description}/></p>
      {action}
    </div>
  );
}
export function Notice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "warning" | "success";
}) {
  const Icon =
    tone === "warning"
      ? AlertTriangle
      : tone === "success"
        ? CircleCheck
        : Info;
  return (
    <div className={"notice notice-" + tone}>
      <Icon size={19} />
      <div>{children}</div>
    </div>
  );
}
export function Modal({
  title,
  subtitle,
  children,
  onClose,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", f);
    const previousStyle = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", f);
      document.body.style.overflow = previousStyle;
    };
  }, [onClose]);
  return createPortal(
    <motion.div
      className="modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={"modal " + (wide ? "modal-wide" : "")}
        initial={{ opacity: 0, y: 15, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
      >
        <div className="modal-header">
          <div>
            <h2>{<NepaliText text={title}/> }</h2>
            {subtitle && <p><NepaliText text={subtitle}/></p>}
          </div>
          <button
            className="icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>,
    document.body,
  );
}
export function Toasts() {
  const { toasts, dismiss } = useWorkspace();
  return (
    <div className="toast-stack" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 15, x: 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className={"toast toast-" + t.kind}
          >
            {t.kind === "success" ? (
              <CircleCheck size={20} />
            ) : t.kind === "error" ? (
              <AlertTriangle size={20} />
            ) : (
              <Info size={20} />
            )}
            <span>{t.message}</span>
            <button
              aria-label="Dismiss notification"
              onClick={() => dismiss(t.id)}
            >
              <X size={16} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
export function StatCard({
  label,
  value,
  detail,
  icon,
  tone = "blue",
  suffix,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  tone?: string;
  suffix?: string;
}) {
  return (
    <motion.div
      className={"stat-card stat-" + tone}
      initial={{ opacity: 0, y: 9 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.22 }}
    >
      <div className="stat-top">
        <span>{<NepaliText text={label}/> }</span>
        <div className="stat-icon">{icon}</div>
      </div>
      <div className="stat-value">
        {value}
        {suffix && <small>{suffix}</small>}
      </div>
      <p>{detail}</p>
    </motion.div>
  );
}
