import { ReactNode } from "react";

/**
 * Title row at the top of a dashboard section. The title is hidden below `lg` by
 * default because the compact mobile header already names the section; pass
 * `showTitleOnMobile` for pages like the overview greeting.
 */
export function PageHeader({ title, subtitle, actions, showTitleOnMobile = false, className = "" }: {
  title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; showTitleOnMobile?: boolean; className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}>
      <div className={`flex-1 min-w-[12rem] ${showTitleOnMobile ? "" : "hidden lg:block"}`}>
        <h1 className="font-display font-bold text-[22px] lg:text-[26px] leading-tight text-ld-text">{title}</h1>
        {subtitle && <p className="text-[13px] text-[#6B5E85] font-semibold mt-0.5">{subtitle}</p>}
      </div>
      {!showTitleOnMobile && subtitle && <p className="lg:hidden w-full text-[13px] text-[#6B5E85] font-semibold">{subtitle}</p>}
      {actions && <div className="flex flex-wrap items-center gap-2 ml-auto">{actions}</div>}
    </div>
  );
}
