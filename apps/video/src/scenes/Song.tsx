/**
 * Song: title card + lyric lines cycling through, each line highlighted in turn (karaoke style),
 * with action prompts along the bottom. Bouncing notes keep the energy up.
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import { LEAD_FRAMES } from "../plan";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { PageBackground } from "../components/Background";
import { Mascot } from "../components/Mascot";
import { SceneFrame, TopStrip, contentAreaStyle } from "../components/Scene";
import { Heading, Pop } from "../components/Text";

const Note: React.FC<{ x: number; y: number; phase: number; color: string; size?: number }> = ({ x, y, phase, color, size = 64 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bounce = Math.abs(Math.sin((frame / fps) * Math.PI * 1.6 + phase)) * 28;
  const rot = Math.sin((frame / fps) * Math.PI * 0.9 + phase) * 12;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} style={{ position: "absolute", left: x, top: y - bounce, transform: `rotate(${rot}deg)` }}>
      <path d="M9 3v11.55A4 4 0 1 0 11 18V7h6V3H9z" fill={color} />
    </svg>
  );
};

export const SongScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps }> = ({ scene, props }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const title = String(scene.data?.title ?? props.lesson.teachingExtra.song?.title ?? "");
  const lines = (scene.data?.lines as string[]) ?? [];
  const actions = (scene.data?.actions as string[]) ?? [];

  // Highlight cycles through lines across the available time.
  const titleFrames = Math.round(fps * 1.2);
  const usable = (scene.narrationDurationInFrames ?? scene.durationInFrames * 0.75) - titleFrames;
  const perLine = lines.length ? Math.max(fps * 0.8, usable / lines.length) : usable;
  const active = Math.min(lines.length - 1, Math.floor(Math.max(0, frame - LEAD_FRAMES - titleFrames) / perLine));
  const lineSize = Math.max(34, Math.min(56, 620 / Math.max(6, lines.length))) * scale;

  return (
    <SceneFrame scene={scene}>
      <PageBackground tint={t.tint} soft={t.soft} />
      <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />
      <Note x={1500} y={200} phase={0} color={colors.secondary} />
      <Note x={1660} y={280} phase={1.2} color={colors.primary} size={52} />
      <Note x={1760} y={190} phase={2.4} color={t.tint} size={44} />
      <Note x={120} y={240} phase={0.8} color={colors.accent} size={56} />

      <div style={contentAreaStyle}>
        <div style={{ flex: "0 0 auto", alignSelf: "flex-end" }}>
          <Mascot ageGroup={props.ageGroup} size={280} />
        </div>
        <div style={{ flex: 1 }}>
          <Heading size={60 * scale} delay={2} color={colors.secondary}>
            Let's sing: {title}
          </Heading>
          <div
            style={{
              marginTop: 30,
              background: colors.surface,
              borderRadius: 36,
              padding: "36px 48px",
              boxShadow: "0 10px 28px rgba(91,44,159,0.14)",
              display: "flex",
              flexDirection: "column",
              gap: 8 * scale,
            }}
          >
            {lines.map((line, i) => {
              const isActive = i === active;
              const s = spring({ frame: frame - LEAD_FRAMES - 4 * i, fps, config: { damping: 16, stiffness: 120 } });
              const grow = spring({ frame: frame - (LEAD_FRAMES + titleFrames + i * perLine), fps, config: { damping: 12, stiffness: 140 } });
              const sc = isActive ? interpolate(grow, [0, 1], [1, 1.06]) : 1;
              return (
                <div
                  key={i}
                  style={{
                    fontFamily: DISPLAY,
                    fontWeight: isActive ? 700 : 500,
                    fontSize: lineSize,
                    lineHeight: 1.25,
                    color: isActive ? colors.primary : colors.text,
                    opacity: interpolate(s, [0, 1], [0, i < active ? 0.55 : 1]),
                    transform: `translateX(${interpolate(s, [0, 1], [40, 0])}px) scale(${sc})`,
                    transformOrigin: "left center",
                    background: isActive ? `linear-gradient(90deg, ${colors.accent}AA, ${colors.accent}00)` : "transparent",
                    borderRadius: 16,
                    padding: "4px 18px",
                  }}
                >
                  {line}
                </div>
              );
            })}
          </div>
          {actions.length ? (
            <div style={{ display: "flex", gap: 16, marginTop: 24, flexWrap: "wrap" }}>
              {actions.map((a, i) => (
                <Pop key={i} delay={LEAD_FRAMES + 30 + i * 8} from={0.6}>
                  <div
                    style={{
                      fontFamily: BODY,
                      fontWeight: 800,
                      fontSize: 26 * scale,
                      color: "#fff",
                      background: t.tint,
                      padding: "10px 24px",
                      borderRadius: 999,
                      boxShadow: "0 5px 0 rgba(0,0,0,0.15)",
                    }}
                  >
                    {a}
                  </div>
                </Pop>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </SceneFrame>
  );
};
