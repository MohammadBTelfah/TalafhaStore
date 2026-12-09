import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap, useGSAP, getLenis } from "../motion/smooth";
import CloseRounded from "@mui/icons-material/CloseRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import ErrorOutlineRounded from "@mui/icons-material/ErrorOutlineRounded";
import InboxRounded from "@mui/icons-material/InboxRounded";
import { statusLabel } from "./api";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* One entrance per page: the page's blocks rise in, once. transform/opacity only. */
export function Page({ children, ready = true }) {
  const ref = useRef(null);
  useGSAP(
    () => {
      if (!ready || reduced() || !ref.current) return;
      gsap.from(ref.current.querySelectorAll(":scope > *"), {
        y: 14,
        opacity: 0,
        duration: 0.55,
        ease: "power3.out",
        stagger: 0.06,
        clearProps: "transform,opacity",
      });
    },
    { scope: ref, dependencies: [ready] }
  );
  return <div ref={ref}>{children}</div>;
}

export function PageHeader({ title, sub, children }) {
  return (
    <header className="a-head">
      <div>
        <h1 className="a-title">{title}</h1>
        {sub && <p className="a-sub">{sub}</p>}
      </div>
      {children && <div className="a-head-actions">{children}</div>}
    </header>
  );
}

export function Loading() {
  return (
    <div className="a-loading" role="status" aria-label="Loading">
      <div className="a-spinner" />
    </div>
  );
}

export function Empty({ title, children, icon }) {
  return (
    <div className="a-empty">
      {icon || <InboxRounded />}
      <b>{title}</b>
      {children}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || "pending").toLowerCase();
  return <span className={`a-badge ${s}`}>{statusLabel(s)}</span>;
}

export function ErrorBar({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="a-error" role="alert">
      <span>{message}</span>
      {onRetry && (
        <button className="a-btn a-btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

/* Close on Escape + lock page scroll while an overlay is open */
function useOverlay(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    getLenis()?.stop();
    return () => {
      getLenis()?.start();
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
}

export function Drawer({ open, title, onClose, children, footer }) {
  useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="adm-portal">
      <div className="a-overlay" onClick={onClose} />
      <aside className="a-drawer" role="dialog" aria-modal="true" aria-label={title}>
        <div className="a-drawer-head">
          <h2>{title}</h2>
          <button className="a-icon-btn" onClick={onClose} aria-label="Close">
            <CloseRounded />
          </button>
        </div>
        <div className="a-drawer-body" data-lenis-prevent>
          {children}
        </div>
        {footer && <div className="a-drawer-foot">{footer}</div>}
      </aside>
    </div>,
    document.querySelector(".adm") || document.body
  );
}

export function Confirm({ open, title, body, confirmLabel = "Delete", danger = true, busy, onConfirm, onClose }) {
  useOverlay(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="adm-portal">
      <div className="a-overlay" onClick={onClose} />
      <div className="a-modal" role="alertdialog" aria-modal="true" aria-label={title}>
        <h3>{title}</h3>
        {body && <p>{body}</p>}
        <div className="a-modal-actions">
          <button className="a-btn" onClick={onClose}>
            Cancel
          </button>
          <button className={`a-btn ${danger ? "a-btn-danger solid" : "a-btn-primary"}`} onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.querySelector(".adm") || document.body
  );
}

/* Toasts */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((text, type = "success") => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, text, type }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="a-toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`a-toast ${t.type}`}>
            {t.type === "error" ? <ErrorOutlineRounded /> : <CheckCircleRounded />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* Animated number for KPIs (rAF, no layout work) */
export function Num({ value, format = (n) => Math.round(n).toLocaleString() }) {
  const [shown, setShown] = useState(reduced() ? value : 0);
  useEffect(() => {
    if (reduced()) {
      setShown(value);
      return undefined;
    }
    const target = Number(value) || 0;
    const start = performance.now();
    let raf;
    const step = (t) => {
      const p = Math.min(1, (t - start) / 800);
      setShown(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(shown)}</>;
}
