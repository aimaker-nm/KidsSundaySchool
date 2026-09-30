/**
 * Story: one scene per bibleTeaching paragraph (introduction first when present).
 * Text reveals word by word, paced to the narration when available. A leading scripture
 * reference ("Genesis 12:1-2 — ...") is split out into a chip.
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ageThemes, colors } from "../brand";
import { BODY, DISPLAY } from "../fonts";
import { LEAD_FRAMES } from "../plan";
import type { PlannedScene } from "../plan";
import type { LessonVideoProps } from "../types";
import { PageBackground } from "../components/Background";
import { LogoMark } from "../components/Logo";
import { Mascot } from "../components/Mascot";
import { SceneFrame, TopStrip, contentAreaStyle } from "../components/Scene";
import { AnimatedWords, Card, Heading, Pop } from "../components/Text";

const REF_RE = /^\s*((?:[1-3]\s)?[A-Z][A-Za-z]+(?:\s[A-Za-z]+)?\s\d+(?::\d+(?:-\d+)?)?)\s*[—–-]\s*(.+)$/s;

export function splitReference(paragraph: string): { ref?: string; text: string } {
  const m = paragraph.match(REF_RE);
  if (m) return { ref: m[1].trim(), text: m[2].trim() };
  // Trailing "(Genesis 1:28)" style
  const tail = paragraph.match(/^(.*)\(([^()]+\d[^()]*)\)\s*$/s);
  if (tail) return { ref: tail[2].trim(), text: tail[1].trim() };
  return { text: paragraph };
}

export const StoryScene: React.FC<{ scene: PlannedScene; props: LessonVideoProps; total: number }> = ({ scene, props, total }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = ageThemes[props.ageGroup];
  const scale = t.textScale;
  const index = (scene.data?.index as number) ?? 0;
  const heading = scene.data?.heading as string | undefined;
  const { ref, text } = splitReference(String(scene.data?.text ?? scene.narrationText));

  const words = text.split(/\s+/).length;
  const span = scene.narrationDurationInFrames
    ? scene.narrationDurationInFrames * 0.85
    : Math.min(scene.durationInFrames * 0.6, (words / t.wordsPerMinute) * 60 * fps);

  const isIntro = index < 0;
  const pageLabel = isIntro ? "Introduction" : `Part ${index + 1} of ${total}`;
  const bookmark = spring({ frame: frame - 4, fps, config: { damping: 14, stiffness: 120 } });
  const fontSize = Math.max(38, Math.min(64, 1500 / Math.sqrt(words + 6))) * scale;

  return (
    <SceneFrame scene={scene}>
      <PageBackground tint={t.tint} soft={t.soft} />
      <TopStrip weekId={props.week.id} weekTitle={props.week.title} ageGroup={props.ageGroup} />

      <div style={contentAreaStyle}>
        <div style={{ flex: "0 0 auto", alignSelf: "flex-end" }}>
          <Mascot ageGroup={props.ageGroup} size={280} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          {heading ? <Heading size={56 * scale} delay={2}>{heading}</Heading> : null}
          <Card style={{ marginTop: heading ? 28 : 0, position: "relative", minHeight: 360, display: "flex", flexDirection: "column", justifyContent: "center" }} accent={t.tint}>
            {/* bookmark tab */}
            <div
              style={{
                position: "absolute",
                top: -14,
                right: 56,
                background: colors.secondary,
                color: "#fff",
                fontFamily: BODY,
                fontWeight: 800,
                fontSize: 26,
                padding: "10px 22px 14px",
                borderRadius: "0 0 18px 18px",
                transform: `translateY(${interpolate(bookmark, [0, 1], [-80, 0])}px)`,
                boxShadow: "0 6px 0 rgba(0,0,0,0.12)",
              }}
            >
              {pageLabel}
            </div>
            {ref ? (
              <Pop delay={8} from={0.6} style={{ display: "inline-block", alignSelf: "flex-start" }}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 14,
                    fontFamily: DISPLAY,
                    fontWeight: 600,
                    fontSize: 34 * scale,
                    color: colors.primary,
                    background: colors.primarySoft,
                    padding: "10px 26px",
                    borderRadius: 999,
                    marginBottom: 26,
                  }}
                >
                  <LogoMark size={40 * scale} />
                  {ref}
                </div>
              </Pop>
            ) : null}
            <div style={{ fontFamily: BODY, fontWeight: 700, fontSize, lineHeight: 1.32, color: colors.text }}>
              <AnimatedWords text={text} delay={LEAD_FRAMES} spanFrames={span} />
            </div>
          </Card>
        </div>
      </div>
    </SceneFrame>
  );
};
