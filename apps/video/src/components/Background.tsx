/**
 * Sunrise Storybook backgrounds: warm cream page with drifting soft shapes, or the gold→orange
 * hero gradient with a slow sunburst for title/outro cards.
 */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { colors, heroGradient } from "../brand";

const Blob: React.FC<{ x: number; y: number; r: number; color: string; speed: number; phase: number; opacity?: number }> = ({
  x,
  y,
  r,
  color,
  speed,
  phase,
  opacity = 0.55,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const dx = Math.sin(t * speed + phase) * 22;
  const dy = Math.cos(t * speed * 0.8 + phase) * 16;
  return (
    <div
      style={{
        position: "absolute",
        left: x - r,
        top: y - r,
        width: r * 2,
        height: r * 2,
        borderRadius: "50%",
        background: color,
        opacity,
        transform: `translate(${dx}px, ${dy}px)`,
        filter: "blur(2px)",
      }}
    />
  );
};

export const PageBackground: React.FC<{ tint?: string; soft?: string }> = ({ tint = colors.accent, soft = colors.primarySoft }) => (
  <AbsoluteFill style={{ background: colors.bg, overflow: "hidden" }}>
    <Blob x={170} y={120} r={220} color={soft} speed={0.5} phase={0} />
    <Blob x={1780} y={180} r={180} color={`${tint}33`} speed={0.4} phase={1.2} />
    <Blob x={1650} y={960} r={260} color={soft} speed={0.35} phase={2.4} />
    <Blob x={260} y={980} r={170} color={`${colors.accent}55`} speed={0.45} phase={3.1} />
    {/* subtle paper grain via gradient */}
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(255,255,255,0.35), rgba(255,255,255,0) 70%)" }} />
  </AbsoluteFill>
);

export const HeroBackground: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rot = (frame / fps) * 6; // degrees per second
  const rays = 14;
  return (
    <AbsoluteFill style={{ background: heroGradient, overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 3200,
          height: 3200,
          marginLeft: -1600,
          marginTop: -1600,
          transform: `rotate(${rot}deg)`,
          background: `repeating-conic-gradient(from 0deg, rgba(255,255,255,0.16) 0deg ${360 / rays / 2}deg, rgba(255,255,255,0) ${360 / rays / 2}deg ${360 / rays}deg)`,
          opacity: 0.9,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(255,255,255,0.28), rgba(255,255,255,0) 60%)" }} />
    </AbsoluteFill>
  );
};

/** Little decorative sparkle that twinkles. */
export const Sparkle: React.FC<{ x: number; y: number; size?: number; color?: string; phase?: number }> = ({
  x,
  y,
  size = 40,
  color = colors.accent,
  phase = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = interpolate(Math.sin((frame / fps) * Math.PI * 1.5 + phase), [-1, 1], [0.55, 1.15]);
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      style={{ position: "absolute", left: x, top: y, transform: `scale(${s}) rotate(${frame * 0.6 + phase * 20}deg)` }}
    >
      <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill={color} />
    </svg>
  );
};
