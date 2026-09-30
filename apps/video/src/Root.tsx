import React from "react";
import { Composition } from "remotion";
import type { CalculateMetadataFunction } from "remotion";
import { LessonVideo } from "./LessonVideo";
import { FPS, HEIGHT, WIDTH, buildPlan } from "./plan";
import { sampleProps } from "./sample";
import type { LessonVideoProps } from "./types";

// Duration comes from narration clip lengths when present, else from the
// per-age reading-speed defaults. Both live in buildPlan().
const calculateMetadata: CalculateMetadataFunction<LessonVideoProps> = async ({ props }) => {
  const plan = buildPlan(props);
  return { durationInFrames: plan.durationInFrames, props };
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="LessonVideo"
      component={LessonVideo}
      width={WIDTH}
      height={HEIGHT}
      fps={FPS}
      durationInFrames={30 * 60}
      defaultProps={sampleProps}
      calculateMetadata={calculateMetadata}
    />
  );
};
