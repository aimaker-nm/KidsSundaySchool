/**
 * MemoryVerse: large verse on a card with a gentle golden highlight sweep across the text, then the reference.
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import { LEAD_FRAMES } from "../plan";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { PageBackground, Sparkle } from "../components/Background";
import { Mascot, SpeechBubble } from "../components/Mascot";
import { SceneFrame, TopStrip } from "../components/Scene";
import { AnimatedWords, Pop, Rise } from "../components/Text";

export const MemoryVerseScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const verse = props.lesson.memoryVerse;
  const words = verse.split(/\s+/).length;
  const fontSize = Math.max(56, Math.min(104, 1900 / Math.sqrt(words + 4))) * scale;

  // Highlight sweep: runs after the words have appeared, repeats slowly.
  const revealSpan = Math.min(scene.durationInFrames * 0.35, fps * 2.5);
  const sweepStart = LEAD_FRAMES + revealSpan + 10;
  const sweepLen = fps * 2.2;
  const sweepT = ((frame - sweepStart) % (sweepLen + fps * 1.5)) / sweepLen;
  const sweepX = frame < sweepStart ? -60 : interpolate(sweepT, [0, 1], [-30, 130], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const refIn = spring({ frame: frame - sweepStart + 20, fps, config: { damping: 14, stiffness: 100 } });

  return (
    <SceneFrame scene={scene}>
      <PageBackground tint={t.tint} soft={t.soft} />
      <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />
      <Sparkle x={1580} y={200} size={56} phase={0} />
      <Sparkle x={1700} y={330} size={34} phase={1.3} color={t.tint} />
      <Sparkle x={200} y={260} size={44} phase={2.1} />

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 30 }}>
        <Pop delay={4} from={0.7}>
          <div
            style={{
              fontFamily: DISPLAY,
              fontWeight: 700,
              fontSize: 44 * scale,
              color: colors.secondary,
              letterSpacing: 2,
              textTransform: "uppercase",
              marginBottom: 26,
              display: "flex",
              alignItems: "center",
              gap: 16,
            }}
          >
            <span style={{ width: 22, height: 22, borderRadius: "50%", background: colors.accent, display: "inline-block" }} />
            Memory Verse
            <span style={{ width: 22, height: 22, borderRadius: "50%", background: colors.accent, display: "inline-block" }} />
          </div>
        </Pop>
        <Rise delay={10} distance={50}>
          <div
            style={{
              position: "relative",
              overflow: "hidden",
              maxWidth: 1460,
              background: colors.surface,
              borderRadius: 48,
              padding: "64px 84px",
              boxShadow: "0 10px 28px rgba(91,44,159,0.14)",
              border: `6px solid ${colors.accent}`,
              textAlign: "center",
            }}
          >
            {/* highlight sweep */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: `${sweepX}%`,
                width: "30%",
                background: `linear-gradient(90deg, rgba(255,210,63,0) 0%, rgba(255,210,63,0.55) 50%, rgba(255,210,63,0) 100%)`,
                pointerEvents: "none",
              }}
            />
            <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize, lineHeight: 1.15, color: colors.text, position: "relative" }}>
              <AnimatedWords text={`“${verse}”`} delay={LEAD_FRAMES} spanFrames={revealSpan} />
            </div>
            <div
              style={{
                marginTop: 30,
                fontFamily: BODY,
                fontWeight: 800,
                fontSize: 42 * scale,
                color: colors.primary,
                opacity: refIn,
                transform: `translateY(${interpolate(refIn, [0, 1], [20, 0])}px)`,
              }}
            >
              — {props.lesson.memoryVerseRef}
            </div>
          </div>
        </Rise>
      </AbsoluteFill>

      <div style={{ position: "absolute", right: 60, bottom: 30, display: "flex", alignItems: "flex-end", gap: 24, flexDirection: "row-reverse" }}>
        <Mascot ageGroup={props.ageGroup} size={230} />
        <Rise delay={sweepStart}>
          <SpeechBubble style={{ marginBottom: 40, maxWidth: 360 }} tail="left">
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 28 * scale, color: colors.primary }}>Let's say it together!</div>
          </SpeechBubble>
        </Rise>
      </div>
    </SceneFrame>
  );
};
