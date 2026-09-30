"use client";
import { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes, TextareaHTMLAttributes, useId } from "react";

export const labelClass = "block text-[11px] font-extrabold uppercase tracking-[.08em] text-[#6B5E85] mb-1.5";
export const fieldClass = "w-full border-2 border-[#E6DFF0] bg-white rounded-ld-sm px-3.5 text-sm text-ld-text placeholder:text-[#9C92B0] outline-none transition focus:border-ld-primary focus:ring-2 focus:ring-ld-primary/20 disabled:opacity-60 disabled:bg-ld-bg";

export function Input({ label, error, className = "", id, leading, ref, ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string; leading?: ReactNode; ref?: Ref<HTMLInputElement> }) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <div className="w-full">
      {label && <label htmlFor={inputId} className={labelClass}>{label}</label>}
      <div className="relative">
        {leading && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9C92B0] pointer-events-none">{leading}</span>}
        <input
          id={inputId}
          ref={ref}
          {...props}
          aria-invalid={error ? true : undefined}
          className={`${fieldClass} h-11 ${leading ? "pl-10" : ""} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-200" : ""} ${className}`}
        />
      </div>
      {error && <p className="text-xs text-red-600 font-semibold mt-1">{error}</p>}
    </div>
  );
}

export function Select({ label, children, className = "", id, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  const auto = useId();
  const selectId = id ?? auto;
  return (
    <div className="w-full">
      {label && <label htmlFor={selectId} className={labelClass}>{label}</label>}
      <select id={selectId} {...props} className={`${fieldClass} h-11 font-bold ${className}`}>
        {children}
      </select>
    </div>
  );
}

export function Textarea({ label, className = "", id, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  const auto = useId();
  const areaId = id ?? auto;
  return (
    <div className="w-full">
      {label && <label htmlFor={areaId} className={labelClass}>{label}</label>}
      <textarea id={areaId} {...props} className={`${fieldClass} py-2.5 ${className}`} />
    </div>
  );
}
