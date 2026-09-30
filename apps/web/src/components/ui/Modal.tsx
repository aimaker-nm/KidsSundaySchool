"use client";
import { ReactNode, useEffect } from "react";
import { IconClose } from "@/components/icons";

export function Modal({ open, onClose, title, children, size = "md" }: { open: boolean; onClose: () => void; title: string; children: ReactNode; size?: "sm" | "md" | "lg" }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const width = size === "sm" ? "max-w-sm" : size === "lg" ? "max-w-2xl" : "max-w-md";
  return (
    <div className="fixed inset-0 bg-ld-text/55 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`bg-ld-surface rounded-t-ld sm:rounded-ld shadow-2xl w-full ${width} max-h-[92vh] overflow-y-auto`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 md:px-6 py-4 border-b border-ld-text/10">
          <h2 className="font-display font-semibold text-lg text-ld-text">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 -mr-2 rounded-[10px] inline-flex items-center justify-center text-[#6B5E85] hover:bg-ld-primary-soft hover:text-ld-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ld-primary/50"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 md:p-6">{children}</div>
      </div>
    </div>
  );
}
