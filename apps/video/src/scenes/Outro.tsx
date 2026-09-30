/**
 * Outro: hero gradient, logo lockup, "See you next week!" and the mascot waving goodbye.
 */
import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND_NAME, ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { HeroBackground, Sparkle } from "../components/Background";
import { LogoLockup } from "../components/Logo";
import { Mascot } from "../components/Mascot";
import { SceneFrame } from "../components/Scene";
import { Pop, Rise } from "../components/Text";

export const OutroScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const wave = Math.sin((frame / fps) * Math.PI * 3) * 10;
  const mascotIn = spring({ frame: frame - 10, fps, config: { damping: 12, stiffness: 90 } });

  return (
    <SceneFrame scene={scene} fadeOut={false}>
      <HeroBackground />
      <Sparkle x={200} y={180} size={50} color="#fff" phase={0.3} />
      <Sparkle x={1660} y={160} size={60} color="#fff" phase={1.8} />
      <Sparkle x={1500} y={880} size={40} color={colors.accent} phase={2.6} />

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", paddingRight: 420 }}>
        <Pop delay={4} from={0.7}>
          <div style={{ background: "rgba(255,255,255,0.92)", padding: "26px 44px", borderRadius: 32, boxShadow: "0 10px 28px rgba(91,44,159,0.18)" }}>
            <LogoLockup height={130} />
          </div>
        </Pop>
        <Rise delay={18} distance={50}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 108 * scale, color: colors.text, marginTop: 44, textAlign: "center", textShadow: "0 6px 0 rgba(255,255,255,0.55)" }}>
            See you next week!
          </div>
        </Rise>
        <Rise delay={30}>
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 36 * scale, color: colors.primaryDark, marginTop: 20, textAlign: "center" }}>
            Keep growing with {BRAND_NAME}
          </div>
        </Rise>
      </AbsoluteFill>

      <div
        style={{
          position: "absolute",
          right: 100,
          bottom: 30,
          transform: `translateY(${interpolate(mascotIn, [0, 1], [500, 0])}px)`,
        }}
      >
        <div style={{ transform: `rotate(${wave}deg)`, transformOrigin: "50% 90%" }}>
          <Mascot ageGroup={props.ageGroup} size={470} />
        </div>
      </div>
    </SceneFrame>
  );
};
