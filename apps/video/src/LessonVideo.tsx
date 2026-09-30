import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { colors } from "./brand";
import { buildPlan } from "./plan";
import type { PlannedScene } from "./plan";
import type { LessonVideoProps } from "./types";
import { TitleScene } from "./scenes/Title";
import { BigTruthScene } from "./scenes/BigTruth";
import { StoryScene } from "./scenes/Story";
import { KeyPointsScene } from "./scenes/KeyPoints";
import { MemoryVerseScene } from "./scenes/MemoryVerse";
import { SongScene } from "./scenes/Song";
import { ThinkAboutItScene } from "./scenes/ThinkAboutIt";
import { ClosingPrayerScene } from "./scenes/ClosingPrayer";
import { OutroScene } from "./scenes/Outro";

const MUSIC_VOLUME = 0.12;

const renderScene = (scene: PlannedScene, props: LessonVideoProps, storyTotal: number) => {
  switch (scene.kind) {
    case "title":
      return <TitleScene scene={scene} props={props} />;
    case "bigTruth":
      return <BigTruthScene scene={scene} props={props} />;
    case "story":
      return <StoryScene scene={scene} props={props} total={storyTotal} />;
    case "keyPoints":
      return <KeyPointsScene scene={scene} props={props} />;
    case "memoryVerse":
      return <MemoryVerseScene scene={scene} props={props} />;
    case "song":
      return <SongScene scene={scene} props={props} />;
    case "thinkAboutIt":
      return <ThinkAboutItScene scene={scene} props={props} />;
    case "closingPrayer":
      return <ClosingPrayerScene scene={scene} props={props} />;
    case "outro":
      return <OutroScene scene={scene} props={props} />;
  }
};

export const LessonVideo: React.FC<LessonVideoProps> = (props) => {
  const plan = useMemo(() => buildPlan(props), [props]);
  const storyTotal = props.lesson.bibleTeaching.length;

  return (
    <AbsoluteFill style={{ background: colors.bg }}>
      {props.music ? <Audio src={staticFile(props.music)} volume={MUSIC_VOLUME} loop /> : null}
      {plan.scenes.map((scene) => (
        <Sequence key={scene.id} from={scene.from} durationInFrames={scene.durationInFrames} name={scene.id}>
          {renderScene(scene, props, storyTotal)}
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
