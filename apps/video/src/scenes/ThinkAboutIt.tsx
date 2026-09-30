/**
 * ThinkAboutIt: also used for the "Live it out" (lifeApplication) card. Heading + question lines
 * that appear one at a time with a thought-bubble motif.
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import { LEAD_FRAMES } from "../plan";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { PageBackground, Sparkle } from "../components/Background";
import { Mascot } from "../components/Mascot";
import { SceneFrame, TopStrip, contentAreaStyle } from "../components/Scene";
import { Heading } from "../components/Text";

export const ThinkAboutItScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const heading = String(scene.data?.heading ?? "Think about it");
  const lines = (scene.data?.lines as string[]) ?? [];
  const isLive = scene.id === "lifeApplication";
  const usable = (scene.narrationDurationInFrames ?? scene.durationInFrames * 0.7) * 0.85;
  const gap = lines.length ? usable / lines.length : 0;
  const fontSize = (lines.length > 2 ? 42 : isLive ? 60 : 50) * scale;

  return (
    <SceneFrame scene={scene}>
      <PageBackground tint={t.tint} soft={t.soft} />
      <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />
      <Sparkle x={1620} y={210} size={48} phase={0.4} color={t.tint} />

      <div style={contentAreaStyle}>
        <div style={{ flex: "0 0 auto", alignSelf: "flex-end", position: "relative" }}>
          {/* thought bubbles rising from the mascot */}
          {[0, 1, 2].map((i) => {
            const s = spring({ frame: frame - 10 - i * 8, fps, config: { damping: 12, stiffness: 90 } });
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  right: -20 - i * 26,
                  top: 40 - i * 40,
                  width: 22 + i * 16,
                  height: 22 + i * 16,
                  borderRadius: "50%",
                  background: colors.surface,
                  boxShadow: "0 6px 16px rgba(91,44,159,0.14)",
                  transform: `scale(${s})`,
                }}
              />
            );
          })}
          <Mascot ageGroup={props.ageGroup} size={280} />
        </div>
        <div style={{ flex: 1 }}>
          <Heading size={60 * scale} delay={2} color={isLive ? colors.secondary : colors.primary}>
            {heading}
          </Heading>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 * scale, marginTop: 34 }}>
            {lines.map((line, i) => {
              const start = LEAD_FRAMES + i * gap;
              const s = spring({ frame: frame - start, fps, config: { damping: 14, stiffness: 100 } });
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 24,
                    opacity: s,
                    transform: `translateY(${interpolate(s, [0, 1], [40, 0])}px)`,
                    background: colors.surface,
                    borderRadius: 30,
                    padding: `${24 * scale}px ${36 * scale}px`,
                    boxShadow: "0 8px 22px rgba(91,44,159,0.12)",
                  }}
                >
                  {!isLive ? (
                    <div
                      style={{
                        flex: "0 0 auto",
                        fontFamily: DISPLAY,
                        fontWeight: 700,
                        fontSize: 56 * scale,
                        color: t.tint,
                        lineHeight: 1,
                        marginTop: -4,
                      }}
                    >
                      ?
                    </div>
                  ) : (
                    <svg viewBox="0 0 24 24" width={54 * scale} height={54 * scale} style={{ flex: "0 0 auto" }}>
                      <path d="M12 21s-7-4.6-9.3-8.6C.6 8.8 3 5 6.6 5c2 0 3.4 1 5.4 3 2-2 3.4-3 5.4-3 3.6 0 6 3.8 3.9 7.4C19 16.4 12 21 12 21z" fill={colors.secondary} />
                    </svg>
                  )}
                  <div style={{ fontFamily: BODY, fontWeight: 700, fontSize, lineHeight: 1.3, color: colors.text }}>{line}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SceneFrame>
  );
};
