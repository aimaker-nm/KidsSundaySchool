import type { ReactNode } from "react";

/** Small line icons (24×24, currentColor) used by the lesson pages and the child home. */
export type IconName = "back" | "print" | "play" | "pen" | "book" | "star" | "lock" | "arrow";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const PATHS: Record<IconName, ReactNode> = {
  back:  <path d="M14 6l-6 6 6 6" {...S} strokeWidth={2.5} />,
  print: <path d="M7 8V3h10v5M5 8h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2z" {...S} />,
  play:  <path d="M6 4l14 8-14 8z" fill="currentColor" />,
  pen:   <path d="M4 20l4-1 11-11-3-3L5 16z" {...S} />,
  book:  <path d="M3 5q4.5-2 9 0v14q-4.5-2-9 0zM21 5q-4.5-2-9 0v14q4.5-2 9 0z" {...S} />,
  star:  <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="currentColor" />,
  lock:  <><rect x="5" y="10" width="14" height="11" rx="2" {...S} /><path d="M8 10V7a4 4 0 0 1 8 0v3" {...S} /></>,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" {...S} strokeWidth={2.5} />,
};

export function Icon({ name, className = "w-4 h-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      {PATHS[name]}
    </svg>
  );
}
