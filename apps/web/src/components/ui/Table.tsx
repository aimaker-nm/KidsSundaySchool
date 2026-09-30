import { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

/** Plain data table primitives with the dashboard's row styling. Wrap in a `Card padding={false}`. */
export function Table({ children, className = "", ...rest }: HTMLAttributes<HTMLTableElement> & { children: ReactNode }) {
  return <table {...rest} className={`w-full border-collapse text-[13px] ${className}`}>{children}</table>;
}

export function Th({ children, className = "", ...rest }: ThHTMLAttributes<HTMLTableCellElement> & { children?: ReactNode }) {
  return (
    <th {...rest} scope={rest.scope ?? "col"} className={`text-left text-[11px] tracking-[.08em] uppercase text-[#6B5E85] font-extrabold px-3 py-2.5 border-b border-ld-text/10 whitespace-nowrap ${className}`}>
      {children}
    </th>
  );
}

export function Td({ children, className = "", ...rest }: TdHTMLAttributes<HTMLTableCellElement> & { children?: ReactNode }) {
  return <td {...rest} className={`px-3 py-2.5 border-b border-ld-text/[.06] align-middle ${className}`}>{children}</td>;
}

export function TableScroll({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`overflow-x-auto ${className}`}>{children}</div>;
}
