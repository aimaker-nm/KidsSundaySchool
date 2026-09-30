import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { PageBackground, Sparkle } from "../components/Background";
import { Mascot, SpeechBubble } from "../components/Mascot";
import { SceneFrame, TopStrip } from "../components/Scene";
import { AnimatedWords, Pop, Rise } from "../components/Text";

export const BigTruthScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const ring = spring({ frame: frame - 6, fps, config: { damping: 10, stiffness: 70 } });

  return (
    <SceneFrame scene={scene}>
      <PageBackground tint={t.tint} soft={t.soft} />
      <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />
      <Sparkle x={1500} y={180} size={50} phase={1} />
      <Sparkle x={300} y={900} size={40} phase={2.5} color={t.tint} />

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 40 }}>
        {/* Sunburst ring behind the truth card */}
        <div
          style={{
            position: "absolute",
            width: 1500,
            height: 1500,
            borderRadius: "50%",
            transform: `scale(${interpolate(ring, [0, 1], [0.2, 1])}) rotate(${frame * 0.15}deg)`,
            background: `repeating-conic-gradient(from 0deg, ${colors.accent}44 0deg 12deg, transparent 12deg 24deg)`,
            opacity: 0.7,
          }}
        />
        <Pop delay={8} from={0.75}>
          <div
            style={{
              display: "inline-block",
              background: colors.primary,
              color: colors.accent,
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 40 * scale,
              padding: "14px 40px",
              borderRadius: 999,
              letterSpacing: 2,
              textTransform: "uppercase",
              boxShadow: `0 6px 0 ${colors.primaryDark}`,
            }}
          >
            Big Truth
          </div>
        </Pop>
        <Rise delay={18} distance={50}>
          <div
            style={{
              marginTop: 40,
              maxWidth: 1400,
              textAlign: "center",
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 96 * scale,
              lineHeight: 1.08,
              color: colors.text,
              background: "rgba(255,255,255,0.9)",
              padding: "56px 72px",
              borderRadius: 48,
              boxShadow: "0 10px 28px rgba(91,44,159,0.14)",
              borderBottom: `16px solid ${t.tint}`,
            }}
          >
            <AnimatedWords text={props.week.bigTruth} delay={22} wordsPerSecond={props.ageGroup === "0-4" ? 1.8 : 2.6} />
          </div>
        </Rise>
      </AbsoluteFill>

      <div style={{ position: "absolute", left: 60, bottom: 30, display: "flex", alignItems: "flex-end", gap: 24 }}>
        <Mascot ageGroup={props.ageGroup} size={230} />
        <Rise delay={40}>
          <SpeechBubble style={{ marginBottom: 150, maxWidth: 420 }}>
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 30 * scale, color: colors.primary }}>Say it with me!</div>
          </SpeechBubble>
        </Rise>
      </div>
    </SceneFrame>
  );
};
