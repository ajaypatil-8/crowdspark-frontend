"use client";

/**
 * CrowdSpark UI kit for the redesigned pages (Explore, dashboards, onboarding).
 * For toasts and yes/no confirmations keep using useToast() and useConfirm().
 */

import Link from "next/link";
import {
  ButtonHTMLAttributes, ComponentProps, HTMLAttributes, InputHTMLAttributes, ReactNode,
  SelectHTMLAttributes, TextareaHTMLAttributes, useEffect, useId, useRef,
} from "react";
import "./kit.css";

const cx = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(" ");

/* ── Buttons ─────────────────────────────────────────────────────────────── */

interface Look {
  variant?: "primary" | "teal" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: ReactNode;
  block?: boolean;
}

const buttonClass = ({ variant = "primary", size = "md", block }: Look, extra?: string) =>
  cx("ui-btn", `ui-btn--${variant}`, `ui-btn--${size}`, block && "ui-btn--block", extra);

export function Button({
  variant, size, icon, block, loading = false, disabled, className, children, type = "button", ...rest
}: Look & { loading?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} type={type} className={buttonClass({ variant, size, block }, className)}
      disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading ? <span className="ui-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

/** A navigation link that looks like a button. */
export function ButtonLink({ variant, size, icon, block, className, children, ...rest }: Look & ComponentProps<typeof Link>) {
  return (
    <Link {...rest} className={buttonClass({ variant, size, block }, className)}>
      {icon}
      {children}
    </Link>
  );
}

/* ── Cards, badges, progress ─────────────────────────────────────────────── */

export function Card({ glass, interactive, className, ...rest }:
  HTMLAttributes<HTMLDivElement> & { glass?: boolean; interactive?: boolean }) {
  return <div {...rest} className={cx("ui-card", glass && "ui-card--glass", interactive && "ui-card--interactive", className)} />;
}

export type Tone = "neutral" | "accent" | "teal" | "success" | "warning" | "danger";

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={cx("ui-badge", `ui-badge--${tone}`)}>{children}</span>;
}

/** Every value of the backend's ProjectStatus, in words people understand. */
const CAMPAIGN_STATUS: Record<string, [string, Tone]> = {
  DRAFT: ["Draft", "neutral"],
  PENDING: ["In review", "warning"],
  APPROVED: ["Live", "teal"],
  FUNDED: ["Funded", "success"],
  FAILED: ["Not funded", "danger"],
  CLOSED: ["Closed", "neutral"],
  REJECTED: ["Rejected", "danger"],
};

export function StatusBadge({ status }: { status: string }) {
  const [label, tone]: [string, Tone] = CAMPAIGN_STATUS[status] ?? [status, "neutral"];
  return <Badge tone={tone}>{label}</Badge>;
}

export function Progress({ value, label }: { value: number; label: string }) {
  const percent = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div className="ui-progress" role="progressbar" aria-label={label}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
      <span style={{ width: `${percent}%` }} />
    </div>
  );
}

/* ── Form fields ─────────────────────────────────────────────────────────── */

interface FieldText {
  label: string;
  hint?: string;
  error?: string;
}

function Field({ label, hint, error, id, children }: FieldText & { id: string; children: ReactNode }) {
  return (
    <div className={cx("ui-field", error && "ui-field--error")}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-note`} className="ui-field__error" role="alert">{error}</p>
        : hint ? <p id={`${id}-note`} className="ui-field__hint">{hint}</p> : null}
    </div>
  );
}

const describedBy = (id: string, hint?: string, error?: string) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": hint || error ? `${id}-note` : undefined,
});

export function Input({ label, hint, error, id, className, ...rest }: FieldText & InputHTMLAttributes<HTMLInputElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Field label={label} hint={hint} error={error} id={fieldId}>
      <input {...rest} {...describedBy(fieldId, hint, error)} className={cx("ui-control", className)} />
    </Field>
  );
}

export function Textarea({ label, hint, error, id, className, ...rest }: FieldText & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Field label={label} hint={hint} error={error} id={fieldId}>
      <textarea {...rest} {...describedBy(fieldId, hint, error)} className={cx("ui-control", className)} />
    </Field>
  );
}

export function Select({ label, hint, error, id, className, children, ...rest }: FieldText & SelectHTMLAttributes<HTMLSelectElement>) {
  const generated = useId();
  const fieldId = id ?? generated;
  return (
    <Field label={label} hint={hint} error={error} id={fieldId}>
      <select {...rest} {...describedBy(fieldId, hint, error)} className={cx("ui-control", className)}>{children}</select>
    </Field>
  );
}

/* ── Loading, empty and error states ─────────────────────────────────────── */

export function Skeleton({ height = 16, width = "100%" }: { height?: number | string; width?: number | string }) {
  return <span className="ui-skeleton" style={{ height, width }} aria-hidden="true" />;
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="ui-state">
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({ title = "This did not load", message, onRetry }:
  { title?: string; message: string; onRetry?: () => void }) {
  return (
    <div className="ui-state ui-state--error" role="alert">
      <h3>{title}</h3>
      <p>{message}</p>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

/* ── Modal ───────────────────────────────────────────────────────────────── */

export function Modal({ open, onClose, title, children, footer }:
  { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // data-lenis-prevent: let the dialog scroll itself instead of the page behind it.
    <dialog ref={ref} className="ui-modal" aria-labelledby={titleId} data-lenis-prevent
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="ui-modal__body">
        <header>
          <h2 id={titleId}>{title}</h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">✕</Button>
        </header>
        {children}
        {footer && <footer>{footer}</footer>}
      </div>
    </dialog>
  );
}
