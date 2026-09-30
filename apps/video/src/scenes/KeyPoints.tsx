/**
 * KeyPoints: numbered list that builds in one item at a time, paced across the narration.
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

export const KeyPointsScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const points = props.lesson.keyPoints;
  const usable = (scene.narrationDurationInFrames ?? scene.durationInFrames * 0.7) * 0.9;
  const gap = points.length > 0 ? usable / points.length : 0;
  const fontSize = (points.length > 3 ? 40 : 48) * scale;

  return (
    <SceneFrame scene={scene}>
      <PageBackground tint={t.tint} soft={t.soft} />
      <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />
      <Sparkle x={1640} y={200} size={46} phase={0.5} />

      <div style={contentAreaStyle}>
        <div style={{ flex: "0 0 auto", alignSelf: "flex-end" }}>
          <Mascot ageGroup={props.ageGroup} size={280} />
        </div>
        <div style={{ flex: 1 }}>
          <Heading size={60 * scale} delay={2}>
            Key Points
          </Heading>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 * scale, marginTop: 34 }}>
            {points.map((p, i) => {
              const start = LEAD_FRAMES + i * gap;
              const s = spring({ frame: frame - start, fps, config: { damping: 13, stiffness: 110 } });
              const x = interpolate(s, [0, 1], [120, 0]);
              const badgeSpin = interpolate(s, [0, 1], [-90, 0]);
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 28,
                    opacity: s,
                    transform: `translateX(${x}px)`,
                    background: colors.surface,
                    borderRadius: 28,
                    padding: `${20 * scale}px ${32 * scale}px`,
                    boxShadow: "0 8px 22px rgba(91,44,159,0.12)",
                    borderLeft: `14px solid ${t.tint}`,
                  }}
                >
                  <div
                    style={{
                      flex: "0 0 auto",
                      width: 78 * scale,
                      height: 78 * scale,
                      borderRadius: "50%",
                      background: colors.accent,
                      color: colors.text,
                      fontFamily: DISPLAY,
                      fontWeight: 700,
                      fontSize: 42 * scale,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transform: `rotate(${badgeSpin}deg)`,
                      boxShadow: `0 5px 0 ${colors.secondary}`,
                    }}
                  >
                    {i + 1}
                  </div>
                  <div style={{ fontFamily: BODY, fontWeight: 700, fontSize, lineHeight: 1.25, color: colors.text }}>{p}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </SceneFrame>
  );
};
