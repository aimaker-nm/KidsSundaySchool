/**
 * Animated text primitives. All timing is frame-based so renders are deterministic.
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";

/** Springs an element in (scale + fade) starting at `delay` frames. */
export const Pop: React.FC<{ delay?: number; children: React.ReactNode; style?: React.CSSProperties; from?: number }> = ({
  delay = 0,
  children,
  style,
  from = 0.6,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 120, mass: 0.8 } });
  const scale = interpolate(s, [0, 1], [from, 1]);
  const opacity = interpolate(frame - delay, [0, 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ transform: `scale(${scale})`, opacity, ...style }}>{children}</div>;
};

/** Slides up + fades in. */
export const Rise: React.FC<{ delay?: number; children: React.ReactNode; style?: React.CSSProperties; distance?: number }> = ({
  delay = 0,
  children,
  style,
  distance = 40,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 18, stiffness: 110 } });
  return (
    <div style={{ transform: `translateY(${interpolate(s, [0, 1], [distance, 0])}px)`, opacity: s, ...style }}>{children}</div>
  );
};

/**
 * Reveals text word by word. `wordsPerSecond` governs pacing; each word pops in with a small spring.
 * `highlightUntil` (frames) may be passed to sync with narration length.
 */
export const AnimatedWords: React.FC<{
  text: string;
  delay?: number;
  wordsPerSecond?: number;
  style?: React.CSSProperties;
  wordStyle?: React.CSSProperties;
  /** Total frames the reveal should span (overrides wordsPerSecond). */
  spanFrames?: number;
}> = ({ text, delay = 0, wordsPerSecond = 3.2, style, wordStyle, spanFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(/\s+/).filter(Boolean);
  const perWord = spanFrames ? spanFrames / Math.max(1, words.length) : fps / wordsPerSecond;
  return (
    <div style={{ display: "inline", ...style }}>
      {words.map((w, i) => {
        const start = delay + i * perWord;
        const s = spring({ frame: frame - start, fps, config: { damping: 16, stiffness: 160 } });
        const op = interpolate(frame - start, [0, 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: op,
              transform: `translateY(${interpolate(s, [0, 1], [14, 0])}px) scale(${interpolate(s, [0, 1], [0.9, 1])})`,
              marginRight: "0.28em",
              ...wordStyle,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Section heading in Fredoka with an underline swash that draws in. */
export const Heading: React.FC<{ children: React.ReactNode; color?: string; size?: number; delay?: number; align?: "left" | "center" }> = ({
  children,
  color = colors.primary,
  size = 64,
  delay = 0,
  align = "left",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 100 } });
  return (
    <div style={{ textAlign: align, display: "flex", flexDirection: "column", alignItems: align === "center" ? "center" : "flex-start" }}>
      <Rise delay={delay}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: size, color, lineHeight: 1.1 }}>{children}</div>
      </Rise>
      <div
        style={{
          height: size * 0.16,
          width: `${interpolate(s, [0, 1], [0, 100])}%`,
          maxWidth: size * 5,
          background: colors.accent,
          borderRadius: 99,
          marginTop: size * 0.12,
        }}
      />
    </div>
  );
};

/** Card surface used for lists, verses, prayers. */
export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties; accent?: string }> = ({ children, style, accent }) => (
  <div
    style={{
      background: colors.surface,
      borderRadius: 36,
      boxShadow: "0 10px 28px rgba(91,44,159,0.14)",
      padding: "48px 56px",
      borderTop: accent ? `14px solid ${accent}` : undefined,
      ...style,
    }}
  >
    {children}
  </div>
);

export const bodyStyle = (size: number, color = colors.text): React.CSSProperties => ({
  fontFamily: BODY,
  fontWeight: 700,
  fontSize: size,
  lineHeight: 1.3,
  color,
});

export const displayStyle = (size: number, color = colors.primary): React.CSSProperties => ({
  fontFamily: DISPLAY,
  fontWeight: 700,
  fontSize: size,
  lineHeight: 1.1,
  color,
});
