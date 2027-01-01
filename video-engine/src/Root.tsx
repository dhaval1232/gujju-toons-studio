import React from "react";
import { Composition } from "remotion";
import { StoryComposition, type StoryCompositionProps } from "./compositions/StoryComposition";
import { ThumbnailComposition } from "./compositions/ThumbnailComposition";
import { BravePilotComposition, type BravePilotProps } from "./compositions/BravePilotComposition";
import { BravePilotThumbnail, type BravePilotThumbProps } from "./compositions/BravePilotThumbnail";
import { TalkingTreeComposition, type TalkingTreeProps } from "./compositions/TalkingTreeComposition";
import { TalkingTreeThumbnail, type TalkingTreeThumbProps } from "./compositions/TalkingTreeThumbnail";
import { MagicWatchComposition, type MagicWatchProps } from "./compositions/MagicWatchComposition";
import { MagicWatchThumbnail, type MagicWatchThumbProps } from "./compositions/MagicWatchThumbnail";
import { TeghbirComposition, type TeghbirProps } from "./compositions/TeghbirComposition";
import { TeghbirThumbnail, type TeghbirThumbProps } from "./compositions/TeghbirThumbnail";
import { GoluCloudComposition, type GoluCloudProps } from "./compositions/GoluCloudComposition";
import { GoluCloudThumbnail, type GoluCloudThumbProps } from "./compositions/GoluCloudThumbnail";
import { KedarnathComposition, type KedarnathProps } from "./compositions/KedarnathComposition";
import { KedarnathThumbnail, type KedarnathThumbProps } from "./compositions/KedarnathThumbnail";
import { DwarkaComposition, type DwarkaProps } from "./compositions/DwarkaComposition";
import { DwarkaThumbnail, type DwarkaThumbProps } from "./compositions/DwarkaThumbnail";
import { Mahadev2027Composition, type Mahadev2027Props } from "./compositions/Mahadev2027Composition";
import { Mahadev2027Thumbnail, type Mahadev2027ThumbProps } from "./compositions/Mahadev2027Thumbnail";
import { FlowerShow2027Composition, type FlowerShow2027Props } from "./compositions/FlowerShow2027Composition";
import { FlowerShow2027Thumbnail, type FlowerShow2027ThumbProps } from "./compositions/FlowerShow2027Thumbnail";
import {
  HappyNewYear2027Composition,
  type HappyNewYear2027Props,
  type NewYear2027StorySpec,
} from "./compositions/HappyNewYear2027Composition";
import {
  HappyNewYear2027Thumbnail,
  type HappyNewYear2027ThumbProps,
} from "./compositions/HappyNewYear2027Thumbnail";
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
      <Composition
        id="MagicWatchComposition"
        component={MagicWatchComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies MagicWatchProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as MagicWatchProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          let totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          if (spec.branding.includeOutro) {
            totalSec += spec.branding.outroDurationSec ?? 7.5;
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
        id="MagicWatchThumbnail"
        component={MagicWatchThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies MagicWatchThumbProps}
      />
      <Composition
        id="TeghbirComposition"
        component={TeghbirComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies TeghbirProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as TeghbirProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          let totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          if (spec.branding.includeOutro) {
            totalSec += spec.branding.outroDurationSec ?? 8.0;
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
        id="TeghbirThumbnail"
        component={TeghbirThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies TeghbirThumbProps}
      />
      <Composition
        id="GoluCloudComposition"
        component={GoluCloudComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies GoluCloudProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as GoluCloudProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          let totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          if (spec.branding.includeOutro) {
            totalSec += spec.branding.outroDurationSec ?? 7.8;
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
        id="GoluCloudThumbnail"
        component={GoluCloudThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies GoluCloudThumbProps}
      />
      <Composition
        id="KedarnathComposition"
        component={KedarnathComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies KedarnathProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as KedarnathProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          const totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="KedarnathThumbnail"
        component={KedarnathThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies KedarnathThumbProps}
      />
      <Composition
        id="DwarkaComposition"
        component={DwarkaComposition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies DwarkaProps}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as DwarkaProps;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          const totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="DwarkaThumbnail"
        component={DwarkaThumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies DwarkaThumbProps}
      />
      <Composition
        id="Mahadev2027Composition"
        component={Mahadev2027Composition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies Mahadev2027Props}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as Mahadev2027Props;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          const totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="Mahadev2027Thumbnail"
        component={Mahadev2027Thumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies Mahadev2027ThumbProps}
      />
      <Composition
        id="FlowerShow2027Composition"
        component={FlowerShow2027Composition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1500}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC } satisfies FlowerShow2027Props}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as FlowerShow2027Props;
          const spec = typed?.spec || DEFAULT_SPEC;
          const fps = spec.fps || 30;
          const totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="FlowerShow2027Thumbnail"
        component={FlowerShow2027Thumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies FlowerShow2027ThumbProps}
      />
      <Composition
        id="HappyNewYear2027Composition"
        component={HappyNewYear2027Composition as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1497}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ spec: DEFAULT_SPEC as unknown as NewYear2027StorySpec } satisfies HappyNewYear2027Props}
        calculateMetadata={({ props }) => {
          const typed = props as unknown as HappyNewYear2027Props;
          const spec = typed?.spec || (DEFAULT_SPEC as unknown as NewYear2027StorySpec);
          const fps = spec.fps || 30;
          const totalSec = spec.scenes.reduce((acc, s) => acc + s.durationSec, 0);
          return {
            durationInFrames: Math.max(30, Math.round(totalSec * fps)),
            fps,
            width: spec.width || 1080,
            height: spec.height || 1920,
          };
        }}
      />
      <Composition
        id="HappyNewYear2027Thumbnail"
        component={HappyNewYear2027Thumbnail as unknown as React.ComponentType<Record<string, unknown>>}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ variant: "youtube" } satisfies HappyNewYear2027ThumbProps}
      />
    </>
  );
};
