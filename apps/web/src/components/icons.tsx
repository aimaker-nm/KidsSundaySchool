import type { SVGProps } from "react";

/**
 * Line icons used across the app shell and dashboard (24x24, stroke currentColor).
 * Shapes match the symbol set in design/layouts.html.
 */
type IconProps = SVGProps<SVGSVGElement> & { className?: string };

function Svg({ className = "w-5 h-5", children, ...rest }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconHome   = (p: IconProps) => <Svg {...p}><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></Svg>;
export const IconKid    = (p: IconProps) => <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Svg>;
export const IconBook   = (p: IconProps) => <Svg {...p}><path d="M3 5q4.5-2 9 0v14q-4.5-2-9 0zM21 5q-4.5-2-9 0v14q4.5-2 9 0z" /></Svg>;
export const IconTeam   = (p: IconProps) => <Svg {...p}><circle cx="9" cy="8" r="3.5" /><circle cx="17" cy="9" r="2.5" /><path d="M2 20a7 7 0 0 1 14 0M16 15a5 5 0 0 1 6 5" /></Svg>;
export const IconCheck  = (p: IconProps) => <Svg {...p}><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M8 12.5l3 3 5-6" /></Svg>;
export const IconChart  = (p: IconProps) => <Svg {...p}><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></Svg>;
export const IconGear   = (p: IconProps) => <Svg {...p}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></Svg>;
export const IconMore   = (p: IconProps) => <Svg {...p} stroke="none"><circle cx="5" cy="12" r="2" fill="currentColor" /><circle cx="12" cy="12" r="2" fill="currentColor" /><circle cx="19" cy="12" r="2" fill="currentColor" /></Svg>;
export const IconPrint  = (p: IconProps) => <Svg {...p}><path d="M7 8V3h10v5M5 8h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2z" /></Svg>;
export const IconPlay   = (p: IconProps) => <Svg {...p} stroke="none"><path d="M6 4l14 8-14 8z" fill="currentColor" /></Svg>;
export const IconPen    = (p: IconProps) => <Svg {...p}><path d="M4 20l4-1 11-11-3-3L5 16z" /></Svg>;
export const IconBack   = (p: IconProps) => <Svg {...p} strokeWidth={2.5}><path d="M14 6l-6 6 6 6" /></Svg>;
export const IconChev   = (p: IconProps) => <Svg {...p} strokeWidth={3}><path d="M6 9l6 6 6-6" /></Svg>;
export const IconArrow  = (p: IconProps) => <Svg {...p} strokeWidth={2.5}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>;
export const IconSearch = (p: IconProps) => <Svg {...p}><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L21 21" /></Svg>;
export const IconTick   = (p: IconProps) => <Svg {...p} strokeWidth={3}><path d="M4 12.5l5 5L20 6.5" /></Svg>;
export const IconStar   = (p: IconProps) => <Svg {...p} stroke="none"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="currentColor" /></Svg>;
export const IconLock   = (p: IconProps) => <Svg {...p}><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></Svg>;
export const IconLink   = (p: IconProps) => <Svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Svg>;
export const IconBolt   = (p: IconProps) => <Svg {...p} stroke="none"><path d="M13 2L4 14h7l-1 8 9-12h-7z" fill="currentColor" /></Svg>;
export const IconMenu   = (p: IconProps) => <Svg {...p} strokeWidth={2.5}><path d="M4 7h16M4 12h16M4 17h16" /></Svg>;
export const IconClose  = (p: IconProps) => <Svg {...p} strokeWidth={2.5}><path d="M6 6l12 12M18 6L6 18" /></Svg>;
export const IconTrash  = (p: IconProps) => <Svg {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></Svg>;
export const IconKey    = (p: IconProps) => <Svg {...p}><circle cx="8" cy="14" r="4" /><path d="M11 11l9-9M16 6l3 3M13 9l3 3" /></Svg>;
export const IconMail   = (p: IconProps) => <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></Svg>;
export const IconWarn   = (p: IconProps) => <Svg {...p}><path d="M12 3l10 18H2z" /><path d="M12 10v5M12 18h.01" /></Svg>;
export const IconChurch = (p: IconProps) => <Svg {...p}><path d="M12 2v4M10 4h4M5 21v-8l7-5 7 5v8M9 21v-5h6v5" /></Svg>;
export const IconPlus   = (p: IconProps) => <Svg {...p} strokeWidth={2.5}><path d="M12 5v14M5 12h14" /></Svg>;
export const IconDownload = (p: IconProps) => <Svg {...p}><path d="M12 3v12M7 10l5 5 5-5M4 21h16" /></Svg>;
