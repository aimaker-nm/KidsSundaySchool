import { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function Input({ label, error, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { label?: string; error?: string }) {
  return (
    <div className="w-full">
      {label && <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">{label}</label>}
      <input
        {...props}
        className={`w-full border-2 rounded-xl px-4 py-2.5 text-sm outline-none transition bg-gray-50 focus:bg-white ${error ? "border-red-400 focus:border-red-500" : "border-gray-200 focus:border-purple-500"} ${className}`}
      />
      {error && <p className="text-xs text-red-600 font-semibold mt-1">{error}</p>}
    </div>
  );
}

export function Select({ label, children, className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <div className="w-full">
      {label && <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">{label}</label>}
      <select
        {...props}
        className={`w-full border-2 border-gray-200 focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm outline-none transition bg-gray-50 focus:bg-white ${className}`}
      >
        {children}
      </select>
    </div>
  );
}

export function Textarea({ label, className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <div className="w-full">
      {label && <label className="block text-xs font-bold text-gray-600 mb-1.5 uppercase tracking-wider">{label}</label>}
      <textarea
        {...props}
        className={`w-full border-2 border-gray-200 focus:border-purple-500 rounded-xl px-4 py-2.5 text-sm outline-none transition bg-gray-50 focus:bg-white ${className}`}
      />
    </div>
  );
}
