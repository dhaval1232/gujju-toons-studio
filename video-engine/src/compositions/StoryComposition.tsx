import "@fontsource/noto-sans-gujarati/400.css";
import "@fontsource/noto-sans-gujarati/700.css";
import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Series,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CharacterRig } from "../characters/CharacterRig";
import { CanvasParticles } from "../components/CanvasParticles";
import { CornerLogo, CreamSubtitle } from "../components/CreamSubtitle";
import { GujjuToonsOutro } from "../components/GujjuToonsOutro";
import { ScenePropsLayer } from "../components/SceneProps";
import { EnvironmentStage } from "../environments/EnvironmentStage";
import type { SceneSpec, StorySpec } from "../types/story";

interface SceneViewProps {
  scene: SceneSpec;
  spec: StorySpec;
  sceneIndex: number;
}

export const SceneView: React.FC<SceneViewProps> = ({ scene, spec, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const totalFrames = Math.max(1, Math.round(scene.durationSec * fps));
  const progress = Math.min(1, frame / totalFrames);

  // Camera movement calculation
  let camScale = 1;
  let camX = 0;
  let camY = 0;

  switch (scene.camera) {
    case "slow_zoom_in":
      camScale = interpolate(progress, [0, 1], [1.0, 1.09]);
      break;
    case "slow_zoom_out":
      camScale = interpolate(progress, [0, 1], [1.1, 1.0]);
      break;
    case "pan_left":
      camScale = 1.06;
      camX = interpolate(progress, [0, 1], [24, -24]);
      break;
    case "pan_right":
      camScale = 1.06;
      camX = interpolate(progress, [0, 1], [-24, 24]);
      break;
    case "closeup":
      camScale = interpolate(progress, [0, 1], [1.12, 1.2]);
      camY = -40;
      break;
    case "wide_reveal":
      camScale = interpolate(progress, [0, 1], [1.08, 1.0]);
      break;
    default:
      camScale = interpolate(progress, [0, 1], [1.0, 1.04]);
  }

  // Smooth quick entry without dark dip between scenes
  const fadeIn =
    sceneIndex === 0 ? 1 : interpolate(frame, [0, Math.min(5, totalFrames - 1)], [0.45, 1], { extrapolateRight: "clamp" });

  // Lip-sync mouth openness for current frame
  const mouthOpen =
    scene.lipSync && scene.lipSync.length > 0
      ? scene.lipSync[Math.min(frame, scene.lipSync.length - 1)] ?? 0
      : 0;

  return (
    <AbsoluteFill style={{ opacity: fadeIn, backgroundColor: "#1a0d06", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${camScale}) translate(${camX}px, ${camY}px)`,
          transformOrigin: "50% 48%",
        }}
      >
        <EnvironmentStage
          environment={scene.environment}
          environmentVariant={scene.environmentVariant}
          timeOfDay={scene.timeOfDay}
          cameraOffsetX={camX}
          width={width}
          height={height}
        />

        {/* Characters Stage */}
        <svg
          width={width}
          height={height}
          viewBox="0 0 1080 1920"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: "absolute", inset: 0 }}
        >
          <ScenePropsLayer
            propsList={(scene.props || []).filter((p) => p === "magic_well" || p === "green_crops" || p === "wish_vision")}
            hasCharacters={scene.characters.length > 0}
          />

          {scene.characters.map((placement, idx) => {
            const profile = spec.characters[placement.characterId];
            if (!profile) return null;
            // Lip-sync speakerCharacterId if specified, else lead character (idx 0)
            const isSpeaker = scene.speakerCharacterId
              ? placement.characterId === scene.speakerCharacterId
              : idx === 0;
            const charMouth = isSpeaker ? mouthOpen : 0;
            // Subtle walking displacement across scene if walking
            const walkShift =
              placement.action === "walking"
                ? interpolate(progress, [0, 1], [-45, 45]) * (placement.flipX ? -1 : 1)
                : 0;
            return (
              <CharacterRig
                key={`${placement.characterId}-${idx}`}
                profile={profile}
                x={placement.x + walkShift}
                y={placement.y}
                scale={placement.scale ?? 1}
                view={placement.view ?? "threeQuarter"}
                action={placement.action ?? "standing"}
                expression={placement.expression ?? scene.emotion}
                flipX={placement.flipX}
                mouthOpen={charMouth}
                seed={sceneIndex * 10 + idx + 1}
              />
            );
          })}

          <ScenePropsLayer
            propsList={(scene.props || []).filter((p) => p !== "magic_well" && p !== "green_crops" && p !== "wish_vision")}
            hasCharacters={scene.characters.length > 0}
          />
        </svg>

        <CanvasParticles
          width={width}
          height={height}
          weather={scene.weather}
          seed={sceneIndex + 1}
        />
      </div>

      {spec.branding.showCornerLogo && (
        <CornerLogo
          logoPath={spec.branding.logoPath || "logo.png"}
          position={spec.branding.cornerPosition || "top-right"}
        />
      )}

      <CreamSubtitle
        blocks={scene.captionBlocks}
        config={spec.subtitles}
        width={width}
      />
    </AbsoluteFill>
  );
};

export interface StoryCompositionProps {
  spec: StorySpec;
  onlySceneId?: string | null;
}

export const StoryComposition: React.FC<StoryCompositionProps> = ({ spec, onlySceneId }) => {
  const { fps, width, height } = useVideoConfig();

  const activeScenes = onlySceneId
    ? spec.scenes.filter((s) => s.id === onlySceneId)
    : spec.scenes;

  return (
    <AbsoluteFill style={{ backgroundColor: "#140a04" }}>
      {!onlySceneId && spec.audioPublicFile && (
        <Audio src={staticFile(spec.audioPublicFile)} />
      )}

      <Series>
        {activeScenes.map((scene, idx) => {
          const durationInFrames = Math.max(15, Math.round(scene.durationSec * fps));
          return (
            <Series.Sequence key={scene.id} durationInFrames={durationInFrames}>
              <SceneView scene={scene} spec={spec} sceneIndex={idx} />
            </Series.Sequence>
          );
        })}

        {!onlySceneId && spec.branding.includeOutro && (
          <Series.Sequence
            durationInFrames={Math.max(
              30,
              Math.round((spec.branding.outroDurationSec ?? 9.5) * fps)
            )}
          >
            <GujjuToonsOutro
              branding={spec.branding}
              subtitles={spec.subtitles}
              width={width}
              height={height}
            />
          </Series.Sequence>
        )}
      </Series>
    </AbsoluteFill>
  );
};
