/**
 * ClosingPrayer: calm purple card, prayer text reveals word by word; optional confession line beneath.
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import { LEAD_FRAMES } from "../plan";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { Sparkle } from "../components/Background";
import { Mascot } from "../components/Mascot";
import { SceneFrame, TopStrip } from "../components/Scene";
import { AnimatedWords, Pop, Rise } from "../components/Text";

export const ClosingPrayerScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const text = String(scene.data?.text ?? "");
  const confession = scene.data?.confession as string | undefined;
  const words = text.split(/\s+/).length;
  const span = scene.narrationDurationInFrames ? scene.narrationDurationInFrames * 0.8 : (words / t.wordsPerMinute) * 60 * fps;
  const fontSize = Math.max(40, Math.min(64, 1500 / Math.sqrt(words + 6))) * scale;
  const glow = interpolate(Math.sin((frame / fps) * Math.PI * 0.7), [-1, 1], [0.35, 0.7]);
  const confIn = spring({ frame: frame - LEAD_FRAMES - span - 10, fps, config: { damping: 14, stiffness: 100 } });

  return (
    <SceneFrame scene={scene}>
      <AbsoluteFill style={{ background: `linear-gradient(160deg, ${colors.primary} 0%, ${colors.primaryDark} 100%)` }}>
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 30%, rgba(255,210,63,${glow * 0.35}), rgba(255,210,63,0) 60%)` }} />
      </AbsoluteFill>
      <div style={{ opacity: 0.9 }}>
        <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />
      </div>
      <Sparkle x={240} y={220} size={44} phase={0} />
      <Sparkle x={1660} y={180} size={56} phase={1.5} />
      <Sparkle x={1560} y={880} size={36} phase={2.7} />

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingTop: 40 }}>
        <Pop delay={4} from={0.7}>
          <div style={{ display: "flex", alignItems: "center", gap: 20, fontFamily: DISPLAY, fontWeight: 700, fontSize: 52 * scale, color: colors.accent, letterSpacing: 1 }}>
            {/* praying hands motif */}
            <svg viewBox="0 0 24 24" width={60 * scale} height={60 * scale}>
              <path d="M12 2c-1.5 3-3 6-3 10v6l3 4 3-4v-6c0-4-1.5-7-3-10z" fill={colors.accent} />
              <path d="M9 12c-2 1-4 3-4 6l3 3 1-2M15 12c2 1 4 3 4 6l-3 3-1-2" fill="none" stroke={colors.accent} strokeWidth="2" strokeLinecap="round" />
            </svg>
            Let's Pray
          </div>
        </Pop>
        <Rise delay={10} distance={40}>
          <div
            style={{
              marginTop: 30,
              maxWidth: 1360,
              textAlign: "center",
              fontFamily: BODY,
              fontWeight: 700,
              fontSize,
              lineHeight: 1.35,
              color: "#fff",
              background: "rgba(255,255,255,0.08)",
              border: "3px solid rgba(255,255,255,0.18)",
              borderRadius: 44,
              padding: "48px 64px",
            }}
          >
            <AnimatedWords text={text} delay={LEAD_FRAMES} spanFrames={span} />
          </div>
        </Rise>
        {confession ? (
          <div
            style={{
              marginTop: 28,
              fontFamily: DISPLAY,
              fontWeight: 600,
              fontSize: 38 * scale,
              color: colors.accent,
              opacity: confIn,
              transform: `translateY(${interpolate(confIn, [0, 1], [20, 0])}px)`,
            }}
          >
            My confession: {confession}
          </div>
        ) : null}
      </AbsoluteFill>

      <div style={{ position: "absolute", left: 60, bottom: 30 }}>
        <Mascot ageGroup={props.ageGroup} size={220} />
      </div>
    </SceneFrame>
  );
};
