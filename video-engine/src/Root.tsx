import React from "react";
import { Composition } from "remotion";
import { StoryComposition, type StoryCompositionProps } from "./compositions/StoryComposition";
import { ThumbnailComposition } from "./compositions/ThumbnailComposition";
import { BravePilotComposition, type BravePilotProps } from "./compositions/BravePilotComposition";
import { BravePilotThumbnail, type BravePilotThumbProps } from "./compositions/BravePilotThumbnail";
import { TalkingTreeComposition, type TalkingTreeProps } from "./compositions/TalkingTreeComposition";
import { TalkingTreeThumbnail, type TalkingTreeThumbProps } from "./compositions/TalkingTreeThumbnail";
import type { StorySpec } from "./types/story";

const DEFAULT_SPEC: StorySpec = {
  id: "default_preview",
  title: "પ્રભુની કૃપા",
  category: "devotional",
  mood: "devotional",
  aspectRatio: "9:16",
  width: 1080,
  height: 1920,
  fps: 30,
  targetDurationSec: 15,
  branding: {
    brandName: "Gujju Toons",
    handle: "@GujjuToons",
    logoPath: "logo.png",
    showCornerLogo: true,
    cornerPosition: "top-right",
    includeOutro: false,
    outroNarration:
      "આવી જ અવનવી અને રસપ્રદ વાર્તાઓ જોવા માટે આજે જ Gujju Toons ને ફોલો કરો.",
  },
  subtitles: {
    backgroundColor: "#f6e7c8",
    borderColor: "#c9a86a",
    textColor: "#24160e",
    highlightColor: "#c62828",
    fontSize: 48,
    bottomOffset: 230,
    maxLines: 2,
  },
  characters: {
    sadhu: {
      id: "sadhu",
      name: "સંત મહારાજ",
      archetype: "sadhu",
      skinTone: "#d99b6c",
      hairColor: "#2a1b12",
      primaryColor: "#e67e22",
      secondaryColor: "#d35400",
      accentColor: "#f7dc6f",
      hasTurban: true,
      hasTilak: true,
      hasMala: true,
      accessory: "staff",
      scale: 1.05,
    },
  },
  scenes: [
    {
      id: "scene_1",
      title: "Preview",
      durationSec: 5,
      environment: "temple",
      timeOfDay: "dawn",
      weather: "petals",
      camera: "slow_zoom_in",
      emotion: "devotion",
      narration: "જય શ્રી કૃષ્ણ",
      characters: [{ characterId: "sadhu", x: 540, y: 1290, action: "praying", expression: "devotion" }],
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StoryComposition"
        component={StoryComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={150}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC, onlySceneId: null } satisfies StoryCompositionProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as StoryCompositionProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          const onlySceneId = typed?.onlySceneId;

          let totalSec = 0;
          if (onlySceneId) {
            const found = spec.scenes.find((s) => s.id === onlySceneId);
            totalSec = found ? found.durationSec : 5;
          } else {
            totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
            if (spec.branding.includeOutro) {
              totalSec += spec.branding.outroDurationSec ?? 9.5;
            }
          }
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="ThumbnailComposition"
        component={ThumbnailComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ titleText: "જાદુઈ કૂવો!" }}
      />
      <Composition
        id="BravePilotComposition"
        component={BravePilotComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies BravePilotProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as BravePilotProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          let totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          if (spec.branding.includeOutro) {
            totalSec += spec.branding.outroDurationSec ?? 9.0;
          }
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="BravePilotThumbnail"
        component={BravePilotThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies BravePilotThumbProps}
      />
      <Composition
        id="TalkingTreeComposition"
        component={TalkingTreeComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies TalkingTreeProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as TalkingTreeProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          let totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          if (spec.branding.includeOutro) {
            totalSec += spec.branding.outroDurationSec ?? 8.5;
          }
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="TalkingTreeThumbnail"
        component={TalkingTreeThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies TalkingTreeThumbProps}
      />
    </>
  );
};
