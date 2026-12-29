import "@fontsource/noto-sans-gujarati/400.css";
import "@fontsource/noto-sans-gujarati/700.css";
import React from "react";
import {
  AbsoluteFill,
  Audio,
  interpolate,
  Series,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { CharacterRig } from "../characters/CharacterRig";
import { CanvasParticles } from "../components/CanvasParticles";
import { CornerLogo, CreamSubtitle } from "../components/CreamSubtitle";
import type { BrandingConfig, CaptionBlock, CharacterProfile, SceneSpec, StorySpec, SubtitleConfig } from "../types/story";
import {
  GiantBanyanTree,
  MorningSkyBackdrop,
  NightSkyBackdrop,
  ParrotProp,
  RohanCharacter,
} from "./TalkingTreeArt";

const VILLAGER_MAN: CharacterProfile = {
  id: "villager_man",
  name: "ગામલોક",
  archetype: "villager",
  skinTone: "#c68652",
  hairColor: "#231710",
  primaryColor: "#d97706",
  secondaryColor: "#9a3412",
  accentColor: "#f4ecd8",
  hasMustache: true,
  hasTurban: true,
  ageGroup: "adult",
  scale: 1.0,
};

const VILLAGER_WOMAN: CharacterProfile = {
  id: "villager_woman",
  name: "ગામની સ્ત્રી",
  archetype: "woman",
  skinTone: "#c98b5b",
  hairColor: "#1d120b",
  primaryColor: "#8e24aa",
  secondaryColor: "#f5b041",
  accentColor: "#ffd54f",
  hasSari: true,
  hasBindi: true,
  ageGroup: "adult",
  scale: 0.98,
};

const VillageHut: React.FC<{ x: number; y: number; doorClose?: number; night?: boolean }> = ({
  x,
  y,
  doorClose = 0,
  night = true,
}) => {
  const doorW = Math.max(4, 62 * (1 - doorClose));
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="-135" y="-120" width="270" height="145" fill={night ? "#5c4d42" : "#f2e5cf"} stroke="#18101c" strokeWidth="4" />
      <polygon points="-162,-118 162,-118 118,-212 -118,-212" fill={night ? "#4a2c1d" : "#b96d40"} stroke="#18101c" strokeWidth="4" />
      {/* Warm Window Glow fading as shutter closes */}
      <rect x="48" y="-76" width="50" height="44" rx="4" fill={night ? "#ffd54f" : "#4e342e"} opacity={1 - doorClose * 0.85} stroke="#18101c" strokeWidth="3" />
      {/* Door opening + closing wooden shutter */}
      <rect x="-32" y="-78" width="64" height="103" fill="#2c1a12" stroke="#18101c" strokeWidth="3" />
      <rect x="-32" y="-78" width={64 - doorW * 0.5} height="103" fill="#6d4c41" stroke="#18101c" strokeWidth="2.5" />
    </g>
  );
};

/* SCENE 1: HOOK — Mysterious tree at midnight (NO parrot!) */
const HookScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = interpolate(frame, [0, scene.durationSec * fps], [1.0, 1.1]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ width: "100%", height: "100%", transform: `scale(${cam})`, transformOrigin: "50% 56%" }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920">
          <NightSkyBackdrop moonX={820} moonY={290} />
          <GiantBanyanTree x={540} y={1290} scale={1.26} night pulseVoice revealParrot={false} />
        </svg>
        <CanvasParticles width={1080} height={1920} weather="fireflies" seed={11} />
      </div>
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 2: FRIGHTENED VILLAGERS closing doors/windows */
const VillagersScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, scene.durationSec * fps));
  const doorClose = Math.min(1, p * 1.4);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <NightSkyBackdrop moonX={250} moonY={290} />
        <VillageHut x={245} y={1230} doorClose={doorClose} night />
        <VillageHut x={835} y={1230} doorClose={doorClose} night />
        <CharacterRig profile={VILLAGER_MAN} x={300} y={1440} scale={1.08} expression="fear" action="standing" seed={2} />
        <CharacterRig profile={VILLAGER_WOMAN} x={770} y={1440} scale={1.05} expression="fear" action="standing" flipX seed={3} />
      </svg>
      <CanvasParticles width={1080} height={1920} weather="dust" seed={22} />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 3: INTRODUCE BRAVE ROHAN with glowing lantern */
const RohanScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;
  const cam = interpolate(frame, [0, scene.durationSec * fps], [1.0, 1.07]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div style={{ width: "100%", height: "100%", transform: `scale(${cam})` }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920">
          <NightSkyBackdrop moonX={820} moonY={270} />
          <VillageHut x={220} y={1235} doorClose={0.8} night />
          <RohanCharacter x={540} y={1485} scale={1.34} expression="brave" holdingLantern mouthOpen={mouth} />
        </svg>
        <CanvasParticles width={1080} height={1920} weather="fireflies" seed={33} />
      </div>
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 4: ROHAN APPROACHES THE MYSTERIOUS TREE */
const ApproachScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, scene.durationSec * fps));
  const rx = interpolate(p, [0, 1], [150, 345]);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <NightSkyBackdrop moonX={220} moonY={280} />
        <GiantBanyanTree x={700} y={1310} scale={1.15} night revealParrot={false} />
        <RohanCharacter x={rx} y={1465} scale={1.12} expression="brave" holdingLantern walking />
      </svg>
      <CanvasParticles width={1080} height={1920} weather="fireflies" seed={44} />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 5: MYSTERIOUS VOICE ("મને બચાવો! મને બચાવો!") — STILL NO PARROT! */
const VoiceScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <NightSkyBackdrop moonX={840} moonY={260} />
        <GiantBanyanTree x={645} y={1305} scale={1.18} night pulseVoice revealParrot={false} />
        <RohanCharacter x={270} y={1470} scale={1.16} expression="scared" holdingLantern mouthOpen={mouth} />
      </svg>
      {/* Floating Speech Echo Callout */}
      <div
        style={{
          position: "absolute",
          top: 560,
          left: "56%",
          transform: `translate(-50%, ${Math.sin(frame * 0.14) * 10}px)`,
          background: "rgba(14, 28, 56, 0.85)",
          border: "3.5px solid #80deea",
          borderRadius: 24,
          padding: "14px 28px",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: 44,
          color: "#e0f7fa",
          boxShadow: "0 0 28px rgba(128,222,234,0.45)",
          whiteSpace: "nowrap",
        }}
      >
        “મને બચાવો!”
      </div>
      <CanvasParticles width={1080} height={1920} weather="fireflies" seed={55} />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 6: CLIMAX — ROHAN DISCOVERS & RESCUES THE PARROT! */
const RescueScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, scene.durationSec * fps));
  const parrotReleased = p > 0.52;
  const fp = Math.max(0, (p - 0.52) / 0.48);
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <NightSkyBackdrop moonX={820} moonY={260} />
        <GiantBanyanTree x={645} y={1310} scale={1.18} night revealParrot={!parrotReleased} />
        {parrotReleased && (
          <ParrotProp
            x={interpolate(fp, [0, 1], [635, 390])}
            y={interpolate(fp, [0, 1], [1160, 820])}
            scale={1.38}
            flying
          />
        )}
        <RohanCharacter x={265} y={1470} scale={1.18} expression="happy" holdingLantern mouthOpen={mouth} />
      </svg>
      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={66} />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 7: MORNING — VILLAGERS LEARN THE TRUTH */
const TruthScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <MorningSkyBackdrop />
        <VillageHut x={245} y={1225} doorClose={0} night={false} />
        <VillageHut x={835} y={1225} doorClose={0} night={false} />
        <GiantBanyanTree x={540} y={1220} scale={0.62} night={false} />
        <CharacterRig profile={VILLAGER_MAN} x={195} y={1450} scale={1.04} expression="surprise" seed={7} />
        <CharacterRig profile={VILLAGER_WOMAN} x={885} y={1450} scale={1.02} expression="happy" flipX seed={8} />
        <RohanCharacter x={540} y={1465} scale={1.18} expression="happy" holdingLantern={false} mouthOpen={mouth} />
        <ParrotProp x={645} y={1030 + Math.sin(frame * 0.14) * 14} scale={1.18} flying />
      </svg>
      <CanvasParticles width={1080} height={1920} weather="petals" seed={77} />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 8: MORAL */
const MoralScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <MorningSkyBackdrop />
        <GiantBanyanTree x={540} y={1240} scale={0.85} night={false} />
        <RohanCharacter x={470} y={1470} scale={1.22} expression="happy" holdingLantern={false} />
        <ParrotProp x={645} y={1065 + Math.sin(frame * 0.15) * 12} scale={1.26} flying />
      </svg>
      <div
        style={{
          position: "absolute",
          top: 230,
          left: "50%",
          transform: "translateX(-50%)",
          width: "88%",
          textAlign: "center",
          background: "linear-gradient(135deg, rgba(20, 38, 66, 0.92), rgba(44, 78, 120, 0.88))",
          border: "4px solid #ffd54f",
          borderRadius: 24,
          padding: "20px 30px",
          boxShadow: "0 14px 32px rgba(0,0,0,0.45)",
        }}
      >
        <div style={{ fontFamily: "'Noto Sans Gujarati', sans-serif", fontSize: 32, fontWeight: 700, color: "#ffd54f" }}>
          વાર્તાનો બોધ
        </div>
        <div style={{ marginTop: 8, fontFamily: "'Noto Sans Gujarati', sans-serif", fontSize: 42, fontWeight: 700, color: "#fff8e1", lineHeight: 1.3 }}>
          ડર કરતાં સમજદારી વધારે શક્તિશાળી છે.
        </div>
      </div>
      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={88} />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* OUTRO: Original Gujju Toons Logo + Like / Share / Follow / Subscribe */
const TreeOutroScene: React.FC<{ branding: BrandingConfig; subtitles: SubtitleConfig }> = ({
  branding,
  subtitles,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoPop = spring({ frame, fps, config: { damping: 12, stiffness: 110 } });
  const btnPop = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 14, stiffness: 130 } });
  const pulse = 1 + 0.03 * Math.sin(frame * 0.14);

  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(circle at 50% 38%, #5e2c14 0%, #2b1308 55%, #160903 100%)",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Noto Sans Gujarati', sans-serif",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          top: "14%",
          borderRadius: "50%",
          background:
            "conic-gradient(from 0deg, rgba(255,213,79,0.18) 0deg 20deg, transparent 20deg 45deg, rgba(255,213,79,0.18) 45deg 65deg, transparent 65deg 90deg, rgba(255,213,79,0.18) 90deg 110deg, transparent 110deg 135deg, rgba(255,213,79,0.18) 135deg 155deg, transparent 155deg 180deg, rgba(255,213,79,0.18) 180deg 200deg, transparent 200deg 225deg, rgba(255,213,79,0.18) 225deg 245deg, transparent 245deg 270deg, rgba(255,213,79,0.18) 270deg 290deg, transparent 290deg 315deg, rgba(255,213,79,0.18) 315deg 335deg, transparent 335deg 360deg)",
          transform: `rotate(${frame * 0.6}deg)`,
          filter: "blur(6px)",
        }}
      />
      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={99} />
      <div
        style={{
          transform: `scale(${interpolate(logoPop, [0, 1], [0.4, 1]) * pulse})`,
          marginTop: -240,
          zIndex: 10,
          filter: "drop-shadow(0 20px 36px rgba(0,0,0,0.6))",
        }}
      >
        <img
          src={staticFile(branding.logoPath || "logo.png")}
          alt="Gujju Toons"
          style={{ width: 470, height: 470, objectFit: "contain" }}
        />
      </div>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: 18,
          maxWidth: 920,
          marginTop: 28,
          zIndex: 10,
          opacity: interpolate(btnPop, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(btnPop, [0, 1], [28, 0])}px)`,
        }}
      >
        {[
          { label: "❤️ Like", bg: "#c62828" },
          { label: "↗ Share", bg: "#ef6c00" },
          { label: "➕ Follow", bg: "#1565c0" },
          { label: "🔔 Subscribe", bg: "#2e7d32" },
        ].map((item, idx) => (
          <div
            key={item.label}
            style={{
              background: item.bg,
              color: "#fff8e7",
              padding: "14px 30px",
              borderRadius: 999,
              fontSize: 32,
              fontWeight: 700,
              border: "3px solid #ffd54f",
              boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
              transform: `scale(${1 + 0.05 * Math.sin(frame * 0.16 + idx * 1.4)})`,
            }}
          >
            {item.label}
          </div>
        ))}
      </div>
      <div style={{ marginTop: 26, color: "#ffd54f", fontSize: 36, fontWeight: 700, zIndex: 10, textShadow: "0 4px 12px rgba(0,0,0,0.65)" }}>
        {branding.handle || "@GujjuToons"}
      </div>
      <CreamSubtitle blocks={branding.outroCaptionBlocks as CaptionBlock[]} config={{ ...subtitles, bottomOffset: 210 }} width={1080} />
    </AbsoluteFill>
  );
};

export interface TalkingTreeProps {
  spec: StorySpec;
}

export const TalkingTreeComposition: React.FC<TalkingTreeProps> = ({ spec }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#070d24" }}>
      {spec.audioPublicFile && <Audio src={staticFile(spec.audioPublicFile)} />}
      <Series>
        {spec.scenes.map((scene) => {
          const durFrames = Math.max(15, Math.round(scene.durationSec * fps));
          return (
            <Series.Sequence key={scene.id} durationInFrames={durFrames}>
              {scene.id.includes("hook") ? (
                <HookScene scene={scene} spec={spec} />
              ) : scene.id.includes("villagers") ? (
                <VillagersScene scene={scene} spec={spec} />
              ) : scene.id.includes("rohan") ? (
                <RohanScene scene={scene} spec={spec} />
              ) : scene.id.includes("approach") ? (
                <ApproachScene scene={scene} spec={spec} />
              ) : scene.id.includes("voice") ? (
                <VoiceScene scene={scene} spec={spec} />
              ) : scene.id.includes("rescue") ? (
                <RescueScene scene={scene} spec={spec} />
              ) : scene.id.includes("truth") ? (
                <TruthScene scene={scene} spec={spec} />
              ) : (
                <MoralScene scene={scene} spec={spec} />
              )}
            </Series.Sequence>
          );
        })}
        {spec.branding.includeOutro && (
          <Series.Sequence durationInFrames={Math.max(30, Math.round((spec.branding.outroDurationSec ?? 8.5) * fps))}>
            <TreeOutroScene branding={spec.branding} subtitles={spec.subtitles} />
          </Series.Sequence>
        )}
      </Series>
    </AbsoluteFill>
  );
};
