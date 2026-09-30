/**
 * The age-group mascot host (Pip / Zuri / Theo / Nia). Loads apps/web/public/brand/<mascot>.svg via
 * public/brand; falls back to a simple friendly inline character in the age tint.
 * Idles with a gentle bob + blink so it feels alive in every scene.
 */
import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { AgeGroup } from "@kss/types";
import { ageThemes, colors } from "../brand";
import { BrandAsset } from "./BrandAsset";

export const MascotFallback: React.FC<{ ageGroup: AgeGroup; size: number; blink?: boolean }> = ({ ageGroup, size, blink }) => {
  const t = ageThemes[ageGroup];
  const eyeH = blink ? 1.5 : 7;
  return (
    <svg viewBox="0 0 120 140" width={size} height={size * (140 / 120)} role="img" aria-label={t.mascotName}>
      {/* body */}
      <ellipse cx="60" cy="92" rx="40" ry="42" fill={t.tint} />
      {/* belly */}
      <ellipse cx="60" cy="102" rx="24" ry="24" fill={t.soft} />
      {/* head */}
      <circle cx="60" cy="48" r="38" fill={t.tint} />
      {/* face */}
      <ellipse cx="60" cy="56" rx="27" ry="22" fill="#fff" />
      {/* eyes */}
      <ellipse cx="48" cy="50" rx="5" ry={eyeH} fill={colors.text} />
      <ellipse cx="72" cy="50" rx="5" ry={eyeH} fill={colors.text} />
      {!blink && <circle cx="50" cy="47" r="1.8" fill="#fff" />}
      {!blink && <circle cx="74" cy="47" r="1.8" fill="#fff" />}
      {/* cheeks */}
      <circle cx="40" cy="62" r="5" fill={colors.secondary} opacity="0.45" />
      <circle cx="80" cy="62" r="5" fill={colors.secondary} opacity="0.45" />
      {/* smile */}
      <path d="M48 66q12 10 24 0" fill="none" stroke={colors.text} strokeWidth="3.5" strokeLinecap="round" />
      {/* tuft */}
      <path d="M52 12q8-14 16 0" fill="none" stroke={colors.primary} strokeWidth="5" strokeLinecap="round" />
      {/* arms */}
      <ellipse cx="20" cy="96" rx="9" ry="16" fill={t.tint} transform="rotate(20 20 96)" />
      <ellipse cx="100" cy="96" rx="9" ry="16" fill={t.tint} transform="rotate(-20 100 96)" />
      {/* feet */}
      <ellipse cx="44" cy="132" rx="14" ry="7" fill={colors.primary} />
      <ellipse cx="76" cy="132" rx="14" ry="7" fill={colors.primary} />
    </svg>
  );
};

export const Mascot: React.FC<{
  ageGroup: AgeGroup;
  size?: number;
  style?: React.CSSProperties;
  /** Disable idle animation (for stills or static badges). */
  still?: boolean;
}> = ({ ageGroup, size = 320, style, still }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[ageGroup];
  const bob = still ? 0 : Math.sin((frame / fps) * Math.PI * 1.2) * 8;
  const tilt = still ? 0 : Math.sin((frame / fps) * Math.PI * 0.6) * 2.5;
  // Blink every ~3.3s for 4 frames.
  const blinkCycle = Math.round(fps * 3.3);
  const blink = !still && frame % blinkCycle < 4;
  const scaleY = blink ? 0.985 : 1;

  return (
    <div
      style={{
        width: size,
        height: size * (140 / 120),
        transform: `translateY(${bob}px) rotate(${tilt}deg) scaleY(${scaleY})`,
        transformOrigin: "50% 100%",
        filter: "drop-shadow(0 12px 22px rgba(42,26,74,0.22))",
        ...style,
      }}
    >
      <BrandAsset
        file={t.mascotFile}
        alt={t.mascotName}
        style={{ width: "100%", height: "100%", objectFit: "contain" }}
        fallback={<MascotFallback ageGroup={ageGroup} size={size} blink={blink} />}
      />
    </div>
  );
};

/** Speech bubble anchored next to the mascot. */
export const SpeechBubble: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; tail?: "left" | "bottom" }> = ({
  children,
  style,
  tail = "left",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wobble = interpolate(Math.sin((frame / fps) * Math.PI * 0.8), [-1, 1], [-1.5, 1.5]);
  return (
    <div
      style={{
        position: "relative",
        background: colors.surface,
        color: colors.text,
        borderRadius: 32,
        padding: "28px 40px",
        boxShadow: "0 10px 28px rgba(91,44,159,0.14)",
        transform: `rotate(${wobble * 0.3}deg)`,
        ...style,
      }}
    >
      {children}
      <div
        style={{
          position: "absolute",
          width: 0,
          height: 0,
          ...(tail === "left"
            ? { left: -26, top: "50%", marginTop: -18, borderTop: "18px solid transparent", borderBottom: "18px solid transparent", borderRight: `28px solid ${colors.surface}` }
            : { bottom: -26, left: "50%", marginLeft: -18, borderLeft: "18px solid transparent", borderRight: "18px solid transparent", borderTop: `28px solid ${colors.surface}` }),
        }}
      />
    </div>
  );
};
