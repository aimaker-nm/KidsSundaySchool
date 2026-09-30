/**
 * SceneFrame: wraps a scene with a cross-fade in/out, and plays the scene's narration clip (if any).
 * Also exposes a small header strip (week badge + age badge) shared across content scenes.
 */
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import type { AgeGroup } from "@kss/types";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import { TRANSITION_FRAMES } from "../plan";
import type { PlannedScene } from "../plan";
import { Mascot } from "./Mascot";

export const SceneFrame: React.FC<{ scene: PlannedScene; children: React.ReactNode; fadeIn?: boolean; fadeOut?: boolean }> = ({
  scene,
  children,
  fadeIn = true,
  fadeOut = true,
}) => {
  const frame = useCurrentFrame();
  const d = scene.durationInFrames;
  const inOp = fadeIn ? interpolate(frame, [0, TRANSITION_FRAMES], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  const outOp = fadeOut ? interpolate(frame, [d - TRANSITION_FRAMES, d], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ opacity: Math.min(inOp, outOp) }}>
      {children}
      {scene.narrationFile ? (
        <Sequence from={scene.narrationFrom} durationInFrames={scene.narrationDurationInFrames} layout="none">
          <Audio src={staticFile(scene.narrationFile)} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

export const AgeBadge: React.FC<{ ageGroup: AgeGroup; size?: number }> = ({ ageGroup, size = 40 }) => {
  const t = ageThemes[ageGroup];
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: size * 0.35,
        background: t.tint,
        color: "#fff",
        fontFamily: DISPLAY,
        fontWeight: 700,
        fontSize: size,
        padding: `${size * 0.3}px ${size * 0.8}px`,
        borderRadius: 999,
        boxShadow: `0 ${size * 0.12}px 0 rgba(0,0,0,0.18)`,
        letterSpacing: 0.5,
      }}
    >
      <span style={{ width: size * 0.5, height: size * 0.5, borderRadius: "50%", background: colors.accent, display: "inline-block" }} />
      {t.label}
    </div>
  );
};

/** Top strip shared by content scenes: week pill on the left, age badge on the right. */
export const TopStrip: React.FC<{ weekId: number; weekTitle: string; ageGroup: AgeGroup }> = ({ weekId, weekTitle, ageGroup }) => (
  <div style={{ position: "absolute", top: 44, left: 72, right: 72, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
    <div
      style={{
        fontFamily: BODY,
        fontWeight: 800,
        fontSize: 30,
        color: colors.primary,
        background: colors.primarySoft,
        padding: "12px 26px",
        borderRadius: 999,
      }}
    >
      Week {weekId} · {weekTitle}
    </div>
    <AgeBadge ageGroup={ageGroup} size={28} />
  </div>
);

/**
 * Content area below the TopStrip. A plain absolutely-positioned box (NOT AbsoluteFill, which also
 * forces width/height 100% and would overflow the frame once insets are applied).
 */
export const contentAreaStyle: React.CSSProperties = {
  position: "absolute",
  top: 150,
  left: 72,
  right: 72,
  bottom: 60,
  display: "flex",
  flexDirection: "row",
  alignItems: "center",
  gap: 48,
};

/** Standard content layout: mascot host on the left, content on the right. */
export const HostLayout: React.FC<{ ageGroup: AgeGroup; children: React.ReactNode; mascotSize?: number; contentStyle?: React.CSSProperties }> = ({
  ageGroup,
  children,
  mascotSize = 300,
  contentStyle,
}) => (
  <div style={{ ...contentAreaStyle, gap: 56 }}>
    <div style={{ flex: "0 0 auto", alignSelf: "flex-end", paddingBottom: 12 }}>
      <Mascot ageGroup={ageGroup} size={mascotSize} />
    </div>
    <div style={{ flex: 1, minWidth: 0, ...contentStyle }}>{children}</div>
  </div>
);
