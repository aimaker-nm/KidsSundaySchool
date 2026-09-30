import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CURRICULUM_NAME, ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { HeroBackground, Sparkle } from "../components/Background";
import { LogoLockup } from "../components/Logo";
import { Mascot } from "../components/Mascot";
import { AgeBadge, SceneFrame } from "../components/Scene";
import { Pop, Rise } from "../components/Text";

export const TitleScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;

  const mascotIn = spring({ frame: frame - 18, fps, config: { damping: 12, stiffness: 90 } });
  const mascotX = interpolate(mascotIn, [0, 1], [400, 0]);

  return (
    <SceneFrame scene={scene} fadeIn={false}>
      <HeroBackground />
      <Sparkle x={220} y={160} size={54} color="#fff" phase={0} />
      <Sparkle x={1560} y={120} size={44} color="#fff" phase={1.4} />
      <Sparkle x={1700} y={820} size={60} color={colors.accent} phase={2.2} />
      <Sparkle x={140} y={860} size={38} color="#fff" phase={3} />

      <AbsoluteFill style={{ padding: "72px 96px" }}>
        <Pop delay={4} from={0.7}>
          <div
            style={{
              display: "inline-flex",
              background: "rgba(255,255,255,0.92)",
              padding: "22px 36px",
              borderRadius: 28,
              boxShadow: "0 10px 28px rgba(91,44,159,0.18)",
            }}
          >
            <LogoLockup height={104} />
          </div>
        </Pop>

        <div style={{ position: "absolute", left: 96, top: 320, width: 1120 }}>
          <Rise delay={14}>
            <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 36 * scale, color: colors.text, opacity: 0.85, letterSpacing: 1 }}>
              {CURRICULUM_NAME} · Week {props.week.id}
            </div>
          </Rise>
          <Rise delay={22} distance={60}>
            <div
              style={{
                fontFamily: DISPLAY,
                fontWeight: 700,
                fontSize: 118 * scale,
                lineHeight: 1.02,
                color: colors.text,
                marginTop: 18,
                textShadow: "0 6px 0 rgba(255,255,255,0.55)",
              }}
            >
              {props.week.title}
            </div>
          </Rise>
          <Rise delay={36}>
            <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 40 * scale, color: colors.primaryDark, marginTop: 28, maxWidth: 1000 }}>
              {props.week.theme}
            </div>
          </Rise>
          <Pop delay={48} from={0.5} style={{ marginTop: 44, display: "inline-block" }}>
            <AgeBadge ageGroup={props.ageGroup} size={44 * Math.min(scale, 1.1)} />
          </Pop>
        </div>

        <div style={{ position: "absolute", right: 120, bottom: 40, transform: `translateX(${mascotX}px)` }}>
          <Mascot ageGroup={props.ageGroup} size={440} />
        </div>
      </AbsoluteFill>
    </SceneFrame>
  );
};
