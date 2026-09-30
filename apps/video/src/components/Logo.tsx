import React from "react";
import { BRAND_NAME, colors } from "../brand";
import { DISPLAY } from "../fonts";
import { BrandAsset } from "./BrandAsset";

/** Inline fallback: sun + open book, mirroring logo-mark.svg. */
export const LogoMarkFallback: React.FC<{ size?: number }> = ({ size = 160 }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={BRAND_NAME}>
    <circle cx="32" cy="27" r="20" fill={colors.accent} />
    <path d="M17 15l6 7 9-12 9 12 6-7-3 19H20z" fill={colors.primary} stroke={colors.primary} strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M9 39q11.5-7 23 0v17q-11.5-7-23 0z" fill="#fff" stroke={colors.primary} strokeWidth="3" strokeLinejoin="round" />
    <path d="M55 39q-11.5-7-23 0v17q11.5-7 23 0z" fill="#fff" stroke={colors.primary} strokeWidth="3" strokeLinejoin="round" />
    <path d="M15 46q8.5-4.5 14 -1.5M49 46q-8.5-4.5-14-1.5" fill="none" stroke={colors.lilac} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const LogoMark: React.FC<{ size?: number; style?: React.CSSProperties }> = ({ size = 160, style }) => (
  <BrandAsset
    file="logo-mark.svg"
    alt={BRAND_NAME}
    style={{ width: size, height: size, ...style }}
    fallback={<LogoMarkFallback size={size} />}
  />
);

/** Fallback lockup: mark + wordmark text set in Fredoka. */
export const LogoLockupFallback: React.FC<{ height?: number; color?: string }> = ({ height = 120, color = colors.primary }) => (
  <div style={{ display: "flex", alignItems: "center", gap: height * 0.2, height }}>
    <LogoMarkFallback size={height} />
    <div style={{ fontFamily: DISPLAY, fontWeight: 700, color, lineHeight: 1, fontSize: height * 0.36 }}>
      <div style={{ fontSize: height * 0.26, fontWeight: 600, opacity: 0.85 }}>The</div>
      <div>Growing Disciples</div>
    </div>
  </div>
);

export const LogoLockup: React.FC<{ height?: number; variant?: "color" | "white" | "mono"; style?: React.CSSProperties }> = ({
  height = 120,
  variant = "color",
  style,
}) => {
  const file = variant === "white" ? "logo-lockup-white.svg" : variant === "mono" ? "logo-lockup-mono.svg" : "logo-lockup.svg";
  // logo-lockup.svg viewBox is 214x64 (aspect ~3.34).
  return (
    <BrandAsset
      file={file}
      alt={BRAND_NAME}
      style={{ height, width: "auto", ...style }}
      fallback={<LogoLockupFallback height={height} color={variant === "white" ? "#fff" : colors.primary} />}
    />
  );
};
