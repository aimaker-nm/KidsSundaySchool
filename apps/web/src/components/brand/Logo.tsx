/**
 * Brand marks. Files live in public/brand/ (see design/brand-kit.md).
 *
 * The SVG lockups carry a live <text> wordmark in Fredoka, which an <img> cannot
 * load from the page's webfonts, so the lockup component uses the PNG rasters.
 * The mark alone has no text and is safe as an SVG.
 */
export function LogoMark({ className = "w-9 h-9", alt = "" }: { className?: string; alt?: string }) {
  return <img src="/brand/logo-mark.svg" alt={alt} className={`block ${className}`} draggable={false} />;
}

export function LogoLockup({ variant = "color", className = "h-12 w-auto" }: { variant?: "color" | "mono" | "white"; className?: string }) {
  const src =
    variant === "white" ? "/brand/png/logo-lockup-white-1200.png" :
    variant === "mono"  ? "/brand/png/logo-lockup-mono-1200.png" :
                          "/brand/png/logo-lockup-1200.png";
  return <img src={src} alt="The Growing Disciples" className={`block ${className}`} draggable={false} />;
}

/** Fredoka 700 in the primary purple, the only HTML rendering of the wordmark the brand kit allows. */
export function Wordmark({ className = "text-lg" }: { className?: string }) {
  return <span className={`font-display font-bold text-ld-primary tracking-[.01em] whitespace-nowrap ${className}`}>The Growing Disciples</span>;
}
