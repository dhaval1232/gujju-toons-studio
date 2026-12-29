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
import { CanvasParticles } from "../components/CanvasParticles";
import { CornerLogo, CreamSubtitle } from "../components/CreamSubtitle";
import type { BrandingConfig, CaptionBlock, SceneSpec, StorySpec, SubtitleConfig } from "../types/story";
import {
  CommercialAirplane,
  DisclaimerBadge,
  IndianFlag,
  LeaderCharacter,
  PilotCharacter,
  ScreenTitleBadge,
} from "./BravePilotArt";

const CloudLayer: React.FC<{ color?: string; opacity?: number; speed?: number }> = ({
  color = "#fff8ee",
  opacity = 0.72,
  speed = 18,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <g fill={color} opacity={opacity}>
      {[
        { y: 260, s: 1.15, offset: 0 },
        { y: 510, s: 0.9, offset: 480 },
        { y: 820, s: 1.3, offset: 220 },
        { y: 1220, s: 1.1, offset: 760 },
      ].map((c, i) => {
        const cx = 1350 - (((t * speed * (0.7 + i * 0.2) + c.offset) % 1650));
        return (
          <g key={i} transform={`translate(${cx}, ${c.y}) scale(${c.s})`}>
            <ellipse cx="0" cy="0" rx="140" ry="48" />
            <ellipse cx="-82" cy="18" rx="88" ry="34" />
            <ellipse cx="86" cy="16" rx="92" ry="36" />
          </g>
        );
      })}
    </g>
  );
};

/* SCENE 1: HOOK — Airplane flying through clouds + courageous pilot */
const HookScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, scene.durationSec * fps));
  const planeX = interpolate(p, [0, 1], [-120, 980]);
  const planeY = interpolate(p, [0, 1], [690, 520]);
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="s1Sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f2547" />
            <stop offset="48%" stopColor="#c85a32" />
            <stop offset="100%" stopColor="#f8c86a" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#s1Sky)" />
        <circle cx="820" cy="430" r="150" fill="#fff3b0" opacity="0.28" />
        <circle cx="820" cy="430" r="72" fill="#fff8d6" opacity="0.92" />
        <CloudLayer opacity={0.45} speed={32} />
        <CommercialAirplane x={planeX} y={planeY} scale={1.15} rotate={-11} />
        <CloudLayer opacity={0.28} speed={56} />
        <PilotCharacter
          x={540}
          y={1560}
          scale={1.38}
          expression="determined"
          mouthOpen={mouth}
        />
      </svg>
      <ScreenTitleBadge text="172 મુસાફરોના જીવ બચાવ્યા!" accent="#ffd54f" top={210} />
      <DisclaimerBadge />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 2: INTRODUCTION — Dubai to Tel Aviv Route Map + Pilot */
const IntroScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, scene.durationSec * fps));
  const t = Math.min(1, p * 1.15);
  // Quadratic Bezier along Dubai -> Tel Aviv
  const x0 = 830, y0 = 760, x1 = 540, y1 = 440, x2 = 240, y2 = 620;
  const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * x1 + t * t * x2;
  const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * y1 + t * t * y2;
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="s2Bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d2b45" />
            <stop offset="55%" stopColor="#1d5b79" />
            <stop offset="100%" stopColor="#468b97" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#s2Bg)" />
        {/* Stylized Map Grid */}
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 98} y1="0" x2={i * 98} y2="1920" stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
        ))}
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 125} x2="1080" y2={i * 125} stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
        ))}
        {/* Landmass shapes */}
        <path d="M 60 520 Q 220 420 410 560 Q 650 610 920 690 Q 980 860 720 960 Q 410 900 180 790 Z" fill="rgba(232,213,167,0.22)" stroke="rgba(255,213,79,0.38)" strokeWidth="3" />
        {/* Dashed Flight Arc */}
        <path d={`M ${x0} ${y0} Q ${x1} ${y1} ${x2} ${y2}`} fill="none" stroke="#ffd54f" strokeWidth="7" strokeDasharray="16 14" strokeLinecap="round" />
        {/* Dubai Pin */}
        <g transform={`translate(${x0}, ${y0})`}>
          <circle r="22" fill="#ff9800" stroke="#fff8e1" strokeWidth="5" />
          <text y="60" textAnchor="middle" fill="#fff8e1" fontSize="34" fontWeight="700" fontFamily="Noto Sans Gujarati">દુબઈ (Dubai)</text>
        </g>
        {/* Tel Aviv Pin */}
        <g transform={`translate(${x2}, ${y2})`}>
          <circle r="22" fill="#4caf50" stroke="#fff8e1" strokeWidth="5" />
          <text y="60" textAnchor="middle" fill="#fff8e1" fontSize="34" fontWeight="700" fontFamily="Noto Sans Gujarati">તેલ અવીવ</text>
        </g>
        {/* Plane tracing route */}
        <CommercialAirplane x={px} y={py} scale={0.48} rotate={-168} />
        {/* Pilot Hero */}
        <PilotCharacter x={540} y={1560} scale={1.24} expression="smiling" mouthOpen={mouth} />
      </svg>
      <ScreenTitleBadge text="કેપ્ટન સ્મિત મચ્છર" subText="30 સપ્ટેમ્બર 2026 • FZ1073" accent="#ffd54f" top={195} />
      <DisclaimerBadge />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 3: SYMBOLIC NON-GRAPHIC EMERGENCY — Storm clouds, alert lights, concerned passengers */
const EmergencyScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const shakeX = Math.sin(frame * 1.4) * 7;
  const shakeY = Math.cos(frame * 1.1) * 5;
  const pulse = 0.16 + 0.14 * Math.abs(Math.sin(frame * 0.22));
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden", transform: `translate(${shakeX}px, ${shakeY}px) scale(1.03)` }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="s3Sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#141824" />
            <stop offset="55%" stopColor="#3c2632" />
            <stop offset="100%" stopColor="#6a3a2f" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#s3Sky)" />
        {/* Soft symbolic amber/red alert wash (NO graphic violence) */}
        <rect width="1080" height="1920" fill="#ff3d00" opacity={pulse} />
        <CloudLayer color="#2c3345" opacity={0.85} speed={70} />
        <CommercialAirplane x={540} y={540} scale={1.12} rotate={14} alertGlow />

        {/* Stylized Cabin Windows with Concerned Passengers */}
        <g transform="translate(540, 960)">
          <rect x="-430" y="-120" width="860" height="215" rx="34" fill="#1e2736" stroke="#ffd54f" strokeWidth="4" />
          {[-280, -95, 95, 280].map((wx, i) => (
            <g key={wx} transform={`translate(${wx}, -10)`}>
              <rect x="-66" y="-82" width="132" height="156" rx="46" fill="#2c3e50" stroke="#90a4ae" strokeWidth="5" />
              {/* Concerned passenger silhouette */}
              <circle cx="0" cy="-14" r="28" fill="#d89b6e" />
              <path d="M -42 66 Q 0 14 42 66 Z" fill={["#e57373", "#64b5f6", "#81c784", "#ffb74d"][i]} />
              <circle cx="-10" cy="-18" r="4" fill="#1b1410" />
              <circle cx="10" cy="-18" r="4" fill="#1b1410" />
              <path d="M -9 -2 Q 0 -9 9 -2" fill="none" stroke="#1b1410" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </g>

        <PilotCharacter
          x={540}
          y={1560}
          scale={1.14}
          expression="concerned"
          showBandage
          mouthOpen={mouth}
        />
      </svg>
      <ScreenTitleBadge text="⚠ વિમાનમાં ગંભીર સંકટ" accent="#ffab40" top={195} />
      <DisclaimerBadge />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 4: BRAVERY & SAFETY — Sunrise breaks through, safe landing & 172 saved */
const BraveryScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = Math.min(1, frame / Math.max(1, scene.durationSec * fps));
  const planeX = interpolate(p, [0, 1], [160, 820]);
  const planeY = interpolate(p, [0, 1], [590, 490]);
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="s4Sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b4f72" />
            <stop offset="50%" stopColor="#3498db" />
            <stop offset="100%" stopColor="#f9e79f" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#s4Sky)" />
        <circle cx="540" cy="540" r="240" fill="#fff59d" opacity="0.34" />
        <CloudLayer color="#fffdf7" opacity={0.62} speed={22} />
        <CommercialAirplane x={planeX} y={planeY} scale={0.96} rotate={-4} />
        <PilotCharacter
          x={540}
          y={1560}
          scale={1.34}
          expression="smiling"
          showBandage
          mouthOpen={mouth}
        />
      </svg>
      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={24} />
      <ScreenTitleBadge text="✓ 172 મુસાફરો સુરક્ષિત!" accent="#a5d6a7" top={200} />
      <DisclaimerBadge />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 5: GUJARAT GOVERNMENT AWARD — CM Bhupendra Patel, Pilot & DyCM Harsh Sanghavi */
const AwardScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bob = Math.sin(frame / fps * 3) * 4;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="s5Stage" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4a1414" />
            <stop offset="55%" stopColor="#7b241c" />
            <stop offset="100%" stopColor="#2c0d0d" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#s5Stage)" />
        {/* Warm golden stage spotlights */}
        <polygon points="540,0 160,1560 920,1560" fill="#ffd54f" opacity="0.14" />
        {/* Red Velvet Stage Floor */}
        <rect x="0" y="1360" width="1080" height="560" fill="#641e16" />
        <rect x="0" y="1352" width="1080" height="14" fill="#d4ac0d" />

        {/* Ceremonial Cheque Banner floating cleanly above hands */}
        <g transform={`translate(540, ${745 + bob})`}>
          <rect x="-250" y="-76" width="500" height="152" rx="18" fill="#fff8e1" stroke="#d4ac0d" strokeWidth="7" />
          <text y="-20" textAnchor="middle" fill="#b71c1c" fontSize="34" fontWeight="700" fontFamily="Noto Sans Gujarati">વિશિષ્ટ ગુજરાત ગરિમા સન્માન</text>
          <text y="38" textAnchor="middle" fill="#1b5e20" fontSize="48" fontWeight="700" fontFamily="Noto Sans Gujarati">₹25 લાખનું ઇનામ</text>
        </g>

        {/* Three Dignitaries: CM (Left), Captain Smit (Center), DyCM (Right) */}
        <LeaderCharacter x={225} y={1380} scale={1.06} variant="cm" />
        <PilotCharacter x={540} y={1395} scale={1.12} expression="smiling" />
        <LeaderCharacter x={855} y={1380} scale={1.06} variant="dycm" />

        {/* Name Labels */}
        {[
          { x: 225, txt: "CM ભૂપેન્દ્ર પટેલ" },
          { x: 540, txt: "કેપ્ટન સ્મિત" },
          { x: 855, txt: "DyCM હર્ષ સંઘવી" },
        ].map((lbl) => (
          <g key={lbl.txt} transform={`translate(${lbl.x}, 1455)`}>
            <rect x="-126" y="-26" width="252" height="50" rx="25" fill="rgba(16,20,34,0.82)" stroke="#ffd54f" strokeWidth="2.5" />
            <text y="9" textAnchor="middle" fill="#fff8e1" fontSize="24" fontWeight="700" fontFamily="Noto Sans Gujarati">{lbl.txt}</text>
          </g>
        ))}
      </svg>
      <CanvasParticles width={1080} height={1920} weather="petals" seed={55} />
      <ScreenTitleBadge text="વિશિષ્ટ ગુજરાત ગરિમા સન્માન" subText="₹25 લાખનું ઇનામ • 27 ડિસેમ્બર 2026" accent="#ffd54f" top={195} />
      <DisclaimerBadge />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 6: TRIBUTE — Indian Flag + Hero Salute */
const TributeScene: React.FC<{ scene: SceneSpec; spec: StorySpec }> = ({ scene, spec }) => {
  const frame = useCurrentFrame();
  const mouth = scene.lipSync?.[Math.min(frame, (scene.lipSync?.length || 1) - 1)] ?? 0;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="s6Bg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1a237e" />
            <stop offset="48%" stopColor="#ff9933" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#138808" stopOpacity="0.65" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="#10203b" />
        <rect width="1080" height="1920" fill="url(#s6Bg)" />
        <IndianFlag x={240} y={420} width={600} height={370} />
        <PilotCharacter
          x={540}
          y={1565}
          scale={1.36}
          expression="salute"
          salute
          mouthOpen={mouth}
        />
      </svg>
      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={66} />
      <ScreenTitleBadge text="ગુજરાતનો સાચો હીરો!" accent="#ffd54f" top={205} />
      <DisclaimerBadge />
      <CornerLogo logoPath={spec.branding.logoPath || "logo.png"} position="top-right" />
      <CreamSubtitle blocks={scene.captionBlocks} config={spec.subtitles} width={1080} />
    </AbsoluteFill>
  );
};

/* SCENE 7: OUTRO — Original Gujju Toons Logo + Like / Share / Follow / Subscribe */
const PilotOutroScene: React.FC<{
  branding: BrandingConfig;
  subtitles: SubtitleConfig;
}> = ({ branding, subtitles }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoPop = spring({ frame, fps, config: { damping: 12, stiffness: 110 } });
  const btnPop = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 14, stiffness: 130 } });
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

      {/* 4 Animated Action Buttons: Like, Share, Follow, Subscribe */}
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

      <div
        style={{
          marginTop: 26,
          color: "#ffd54f",
          fontSize: 36,
          fontWeight: 700,
          zIndex: 10,
          textShadow: "0 4px 12px rgba(0,0,0,0.65)",
        }}
      >
        {branding.handle || "@GujjuToons"}
      </div>

      <CreamSubtitle
        blocks={branding.outroCaptionBlocks as CaptionBlock[]}
        config={{ ...subtitles, bottomOffset: 210 }}
        width={1080}
      />
    </AbsoluteFill>
  );
};

export interface BravePilotProps {
  spec: StorySpec;
}

export const BravePilotComposition: React.FC<BravePilotProps> = ({ spec }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#0e1524" }}>
      {spec.audioPublicFile && <Audio src={staticFile(spec.audioPublicFile)} />}
      <Series>
        {spec.scenes.map((scene) => {
          const durFrames = Math.max(15, Math.round(scene.durationSec * fps));
          return (
            <Series.Sequence key={scene.id} durationInFrames={durFrames}>
              {scene.id.includes("hook") ? (
                <HookScene scene={scene} spec={spec} />
              ) : scene.id.includes("intro") ? (
                <IntroScene scene={scene} spec={spec} />
              ) : scene.id.includes("emergency") ? (
                <EmergencyScene scene={scene} spec={spec} />
              ) : scene.id.includes("bravery") ? (
                <BraveryScene scene={scene} spec={spec} />
              ) : scene.id.includes("award") ? (
                <AwardScene scene={scene} spec={spec} />
              ) : (
                <TributeScene scene={scene} spec={spec} />
              )}
            </Series.Sequence>
          );
        })}

        {spec.branding.includeOutro && (
          <Series.Sequence
            durationInFrames={Math.max(30, Math.round((spec.branding.outroDurationSec ?? 9.0) * fps))}
          >
            <PilotOutroScene branding={spec.branding} subtitles={spec.subtitles} />
          </Series.Sequence>
        )}
      </Series>
    </AbsoluteFill>
  );
};
