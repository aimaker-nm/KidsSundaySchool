"use client";
import { ReactNode, useEffect, useId, useRef } from "react";
import { IconClose } from "@/components/icons";

const FOCUSABLE = [
  "a[href]", "area[href]", "button:not([disabled])", "input:not([disabled]):not([type=hidden])",
  "select:not([disabled])", "textarea:not([disabled])", "iframe", "[contenteditable=true]",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE))
    .filter(el => !el.hasAttribute("inert") && el.getClientRects().length > 0);
}

/**
 * Accessible dialog: role="dialog" + aria-modal, labelled by its title. On open, focus moves to
 * the first focusable element in the body (falling back to the close button, then the dialog);
 * Tab / Shift+Tab are trapped inside; Escape closes; focus returns to the opener on close.
 * `footer` renders a fixed bar under the scrolling body (for Save / Cancel rows).
 */
export function Modal({ open, onClose, title, eyebrow, children, footer, size = "md" }: {
  open: boolean; onClose: () => void; title: ReactNode; eyebrow?: ReactNode; children: ReactNode; footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // Keep the latest onClose without re-running the focus effect (callers often pass inline lambdas).
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const first = (bodyRef.current && focusables(bodyRef.current)[0]) ?? focusables(dialog)[0] ?? dialog;
    first.focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onCloseRef.current(); return; }
      if (e.key !== "Tab") return;
      const items = focusables(dialog);
      if (items.length === 0) { e.preventDefault(); dialog.focus(); return; }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === firstEl || active === dialog || !dialog.contains(active))) {
        e.preventDefault(); lastEl.focus();
      } else if (!e.shiftKey && (active === lastEl || !dialog.contains(active))) {
        e.preventDefault(); firstEl.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;
  const width = size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-md";
  return (
    <div className="fixed inset-0 bg-ld-text/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`bg-ld-surface rounded-t-ld sm:rounded-ld shadow-2xl w-full ${width} max-h-[92vh] flex flex-col outline-none`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-5 md:px-6 py-4 border-b border-ld-text/10 flex-none">
          <div className="min-w-0">
            {eyebrow && <div className="text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85] mb-0.5">{eyebrow}</div>}
            <h2 id={titleId} className="font-display font-semibold text-lg text-ld-text">{title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 -mr-2 rounded-[10px] inline-flex items-center justify-center flex-none text-[#6B5E85] hover:bg-ld-primary-soft hover:text-ld-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
        <div ref={bodyRef} className="p-5 md:p-6 overflow-y-auto min-h-0 flex-1">{children}</div>
        {footer && <div className="px-5 md:px-6 py-3.5 border-t border-ld-text/10 flex-none">{footer}</div>}
      </div>
    </div>
  );
}
