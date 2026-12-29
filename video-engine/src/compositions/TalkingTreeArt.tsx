import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

const OUTLINE = "#18101c";

export const NightSkyBackdrop: React.FC<{ moonX?: number; moonY?: number }> = ({
  moonX = 820,
  moonY = 290,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <g>
      <defs>
        <linearGradient id="ttNightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#070d24" />
          <stop offset="48%" stopColor="#13224a" />
          <stop offset="100%" stopColor="#26406b" />
        </linearGradient>
        <radialGradient id="ttMoonGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.95" />
          <stop offset="40%" stopColor="#dce9ff" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#dce9ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#ttNightSky)" />
      {/* Twinkling Stars */}
      {[
        [120, 140], [260, 220], [420, 110], [590, 190], [740, 105],
        [940, 160], [180, 390], [340, 350], [670, 340], [920, 420],
        [80, 520], [490, 290],
      ].map(([sx, sy], i) => (
        <circle
          key={i}
          cx={sx}
          cy={sy}
          r={i % 3 === 0 ? 4 : 2.5}
          fill="#fffdf0"
          opacity={0.45 + 0.55 * Math.abs(Math.sin(t * 2.1 + i))}
        />
      ))}
      {/* Glowing Full Moon */}
      <circle cx={moonX} cy={moonY} r="190" fill="url(#ttMoonGlow)" />
      <circle cx={moonX} cy={moonY} r="64" fill="#fff9e2" />
      <circle cx={moonX - 18} cy={moonY - 12} r="12" fill="rgba(210,200,170,0.45)" />
      <circle cx={moonX + 16} cy={moonY + 14} r="9" fill="rgba(210,200,170,0.38)" />
      {/* Distant hills */}
      <path d="M -80 1240 Q 220 1010 540 1180 Q 860 1020 1160 1220 L 1160 1400 L -80 1400 Z" fill="#101a36" opacity="0.88" />
      {/* Night Ground */}
      <rect x="0" y="1220" width="1080" height="700" fill="#142336" />
      {/* Soft drifting mist */}
      <ellipse
        cx={540 + Math.sin(t * 0.7) * 55}
        cy="1265"
        rx="620"
        ry="55"
        fill="rgba(180,210,255,0.12)"
      />
    </g>
  );
};

export const MorningSkyBackdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <g>
      <defs>
        <linearGradient id="ttDaySky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a90d9" />
          <stop offset="55%" stopColor="#a6d8f5" />
          <stop offset="100%" stopColor="#fceabb" />
        </linearGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#ttDaySky)" />
      <circle cx="800" cy="310" r="150" fill="#fff59d" opacity="0.4" />
      <circle cx="800" cy="310" r="64" fill="#fffde7" />
      <g fill="#ffffff" opacity="0.72" transform={`translate(${Math.sin(t * 0.4) * 35}, 0)`}>
        <ellipse cx="260" cy="270" rx="115" ry="38" />
        <ellipse cx="200" cy="285" rx="75" ry="26" />
        <ellipse cx="325" cy="282" rx="78" ry="28" />
      </g>
      <path d="M -80 1240 Q 260 1040 580 1190 Q 860 1030 1160 1210 L 1160 1400 L -80 1400 Z" fill="#6b9f58" opacity="0.65" />
      <rect x="0" y="1220" width="1080" height="700" fill="#528e3c" />
    </g>
  );
};

export const ParrotProp: React.FC<{
  x: number;
  y: number;
  scale?: number;
  flying?: boolean;
}> = ({ x, y, scale = 1, flying = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const flap = Math.sin((frame / fps) * (flying ? 14 : 4)) * (flying ? 26 : 6);
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Tail feathers */}
      <path d="M 14 14 L 58 64 L 38 68 L 4 22 Z" fill="#1b5e20" stroke={OUTLINE} strokeWidth="2.8" />
      <path d="M 22 10 L 72 52 L 56 60 L 14 18 Z" fill="#43a047" stroke={OUTLINE} strokeWidth="2.4" />
      {/* Body */}
      <ellipse cx="0" cy="0" rx="28" ry="36" fill="#4caf50" stroke={OUTLINE} strokeWidth="3.2" transform="rotate(-12)" />
      {/* Wing */}
      <g transform={`translate(4, -6) rotate(${flap})`}>
        <path d="M -10 -4 Q 26 -14 34 14 Q 10 26 -12 10 Z" fill="#2e7d32" stroke={OUTLINE} strokeWidth="2.8" />
      </g>
      {/* Head */}
      <circle cx="-12" cy="-32" r="22" fill="#66bb6a" stroke={OUTLINE} strokeWidth="3.2" />
      {/* Red Ring / Neck Accent */}
      <path d="M -28 -16 Q -10 -8 8 -18" fill="none" stroke="#e53935" strokeWidth="5" strokeLinecap="round" />
      {/* Bright Red Curved Beak */}
      <path d="M -30 -34 Q -52 -34 -44 -14 Q -36 -20 -26 -24 Z" fill="#e53935" stroke={OUTLINE} strokeWidth="2.6" />
      {/* Friendly Expressive Eye */}
      <circle cx="-20" cy="-36" r="6" fill="#ffffff" stroke={OUTLINE} strokeWidth="2" />
      <circle cx="-21" cy="-36" r="3" fill="#121212" />
      <circle cx="-22" cy="-37" r="1.2" fill="#ffffff" />
    </g>
  );
};

export const GiantBanyanTree: React.FC<{
  x: number;
  y: number;
  scale?: number;
  night?: boolean;
  pulseVoice?: boolean;
  revealParrot?: boolean;
}> = ({ x, y, scale = 1, night = true, pulseVoice = false, revealParrot = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sway = Math.sin(t * 1.4) * 2.2;
  const ringP = (t * 0.9) % 1;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Ground shadow */}
      <ellipse cx="0" cy="52" rx="235" ry="38" fill="rgba(4,8,18,0.48)" />

      {/* Hanging Banyan Aerial Roots */}
      <g stroke={night ? "#362720" : "#5d4037"} strokeWidth="8" strokeLinecap="round" fill="none">
        <path d={`M -165 -260 Q ${-175 + sway * 2} -100 -150 25`} />
        <path d={`M 165 -260 Q ${175 - sway * 2} -100 150 30`} />
        <path d={`M -210 -220 Q ${-220 + sway * 2} -110 -195 -10`} />
        <path d={`M 210 -220 Q ${220 - sway * 2} -110 198 -5`} />
      </g>

      {/* Main Giant Trunk & Spreading Roots */}
      <path
        d="M -180 56 Q -110 -10 -105 -150 Q -100 -260 -150 -340 L 150 -340 Q 100 -260 105 -150 Q 110 -10 180 56 Q 85 26 25 46 Q -30 22 -180 56 Z"
        fill={night ? "#3b2820" : "#6d4c41"}
        stroke={OUTLINE}
        strokeWidth="5"
      />
      {/* Bark Lines */}
      <g stroke={night ? "#241610" : "#4e342e"} strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M -55 -280 Q -65 -140 -88 18" />
        <path d="M 60 -275 Q 72 -150 92 20" />
        <path d="M 0 -290 Q -10 -230 4 -175" />
      </g>

      {/* Dark Hollow Cavity (બખોલ) */}
      <ellipse cx="0" cy="-98" rx="46" ry="62" fill="#0d080c" stroke={night ? "#5c4033" : "#4e342e"} strokeWidth="7" />

      {/* Mystical Sound Waves when tree speaks (NO parrot revealed!) */}
      {pulseVoice && (
        <g transform="translate(0, -98)">
          {[0, 0.5].map((off, i) => {
            const p = (ringP + off) % 1;
            return (
              <ellipse
                key={i}
                cx="0"
                cy="0"
                rx={48 + p * 175}
                ry={62 + p * 175}
                fill="none"
                stroke="#80deea"
                strokeWidth="5"
                opacity={(1 - p) * 0.72}
              />
            );
          })}
        </g>
      )}

      {/* Parrot inside hollow ONLY when revealParrot is true */}
      {revealParrot && <ParrotProp x={2} y={-82} scale={1.1} />}

      {/* Huge Layered Canopy */}
      <g transform={`translate(${sway * 1.6}, -370)`}>
        <ellipse cx="-165" cy="45" rx="145" ry="95" fill={night ? "#13302b" : "#2e7d32"} stroke={OUTLINE} strokeWidth="5" />
        <ellipse cx="165" cy="45" rx="145" ry="95" fill={night ? "#13302b" : "#2e7d32"} stroke={OUTLINE} strokeWidth="5" />
        <ellipse cx="-85" cy="-45" rx="150" ry="102" fill={night ? "#1a423a" : "#388e3c"} stroke={OUTLINE} strokeWidth="5" />
        <ellipse cx="85" cy="-45" rx="150" ry="102" fill={night ? "#1a423a" : "#388e3c"} stroke={OUTLINE} strokeWidth="5" />
        <ellipse cx="0" cy="-95" rx="165" ry="108" fill={night ? "#215447" : "#4caf50"} stroke={OUTLINE} strokeWidth="5" />
        {/* Moonlit highlight rim */}
        {night && (
          <path d="M -95 -165 Q 0 -208 115 -148" fill="none" stroke="rgba(210,235,255,0.4)" strokeWidth="8" strokeLinecap="round" />
        )}
      </g>
    </g>
  );
};

export const RohanCharacter: React.FC<{
  x: number;
  y: number;
  scale?: number;
  expression?: "brave" | "surprise" | "scared" | "happy";
  holdingLantern?: boolean;
  walking?: boolean;
  flipX?: boolean;
  mouthOpen?: number;
}> = ({
  x,
  y,
  scale = 1,
  expression = "brave",
  holdingLantern = true,
  walking = false,
  flipX = false,
  mouthOpen = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const walkSwing = walking ? Math.sin(t * 7.2) : 0;
  const bob = walking ? Math.abs(Math.sin(t * 7.2)) * 8 : Math.sin(t * 2.4) * 2.5;
  const blink = (t + 0.5) % 3.6 > 3.43;
  const flicker = 0.85 + 0.15 * Math.sin(t * 14);
  const dir = flipX ? -1 : 1;

  return (
    <g transform={`translate(${x}, ${y}) scale(${dir * scale}, ${scale})`}>
      <ellipse cx="0" cy="18" rx="68" ry="14" fill="rgba(4,8,18,0.38)" />
      <g transform={`translate(0, ${-bob})`}>
        {/* Legs */}
        <g transform={`translate(-18, -110) rotate(${walkSwing * 20})`}>
          <rect x="-14" y="0" width="28" height="106" rx="10" fill="#f4efe4" stroke={OUTLINE} strokeWidth="3.5" />
          <ellipse cx="2" cy="110" rx="20" ry="10" fill="#5d3a24" stroke={OUTLINE} strokeWidth="3" />
        </g>
        <g transform={`translate(18, -110) rotate(${-walkSwing * 20})`}>
          <rect x="-14" y="0" width="28" height="106" rx="10" fill="#f4efe4" stroke={OUTLINE} strokeWidth="3.5" />
          <ellipse cx="2" cy="110" rx="20" ry="10" fill="#5d3a24" stroke={OUTLINE} strokeWidth="3" />
        </g>

        {/* Teal Traditional Kurta */}
        <path
          d="M -56 -248 Q 0 -260 56 -248 L 66 -94 Q 0 -82 -66 -94 Z"
          fill="#00897b"
          stroke={OUTLINE}
          strokeWidth="4"
        />
        <line x1="0" y1="-248" x2="0" y2="-190" stroke={OUTLINE} strokeWidth="3" />
        <circle cx="0" cy="-226" r="3" fill="#ffd54f" />
        <circle cx="0" cy="-208" r="3" fill="#ffd54f" />

        {/* Left Arm */}
        <g transform={`translate(-60, -234) rotate(${walking ? -walkSwing * 18 : 10})`}>
          <rect x="-14" y="0" width="28" height="108" rx="13" fill="#00897b" stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="0" cy="118" r="14" fill="#d99f72" stroke={OUTLINE} strokeWidth="3" />
        </g>

        {/* Right Arm + Optional Glowing Brass Lantern */}
        <g transform={`translate(60, -234) rotate(${holdingLantern ? -42 : walking ? walkSwing * 18 : -10})`}>
          <rect x="-14" y="0" width="28" height="108" rx="13" fill="#00897b" stroke={OUTLINE} strokeWidth="3.5" />
          <circle cx="0" cy="118" r="14" fill="#d99f72" stroke={OUTLINE} strokeWidth="3" />
          {holdingLantern && (
            <g transform="translate(8, 134) rotate(42)">
              {/* Warm Glowing Aura */}
              <circle cx="0" cy="36" r={115 * flicker} fill="#ffd54f" opacity="0.22" />
              <circle cx="0" cy="36" r={62 * flicker} fill="#ffecb3" opacity="0.32" />
              {/* Handle */}
              <path d="M -14 0 Q 0 -18 14 0" fill="none" stroke="#d4ac0d" strokeWidth="4" />
              {/* Cap & Base */}
              <rect x="-18" y="0" width="36" height="10" rx="3" fill="#8d5524" stroke={OUTLINE} strokeWidth="2.5" />
              <rect x="-22" y="10" width="44" height="44" rx="8" fill="#ffe082" stroke={OUTLINE} strokeWidth="3" />
              <ellipse cx="0" cy="32" rx={10 * flicker} ry={16 * flicker} fill="#ff9800" />
              <ellipse cx="0" cy="35" rx={5 * flicker} ry={9 * flicker} fill="#fffde7" />
              <rect x="-20" y="54" width="40" height="10" rx="3" fill="#8d5524" stroke={OUTLINE} strokeWidth="2.5" />
            </g>
          )}
        </g>

        {/* Neck & Head */}
        <rect x="-16" y="-276" width="32" height="32" rx="10" fill="#d99f72" stroke={OUTLINE} strokeWidth="3.5" />
        <g transform="translate(0, -330)">
          <ellipse cx="-52" cy="6" rx="11" ry="16" fill="#d99f72" stroke={OUTLINE} strokeWidth="3.5" />
          <ellipse cx="52" cy="6" rx="11" ry="16" fill="#d99f72" stroke={OUTLINE} strokeWidth="3.5" />
          <path
            d="M -50 -6 C -52 -52 -28 -66 0 -66 C 28 -66 52 -52 50 -6 C 48 34 26 56 0 56 C -26 56 -48 34 -50 -6 Z"
            fill="#e4b084"
            stroke={OUTLINE}
            strokeWidth="4"
          />
          {/* Youthful Dark Hair */}
          <path
            d="M -54 -14 Q -52 -72 0 -74 Q 52 -72 54 -14 Q 32 -40 4 -28 Q -24 -42 -54 -14 Z"
            fill="#1e1510"
            stroke={OUTLINE}
            strokeWidth="3.5"
          />
          {/* Eyes */}
          {[-20, 20].map((ex, i) => (
            <g key={ex} transform={`translate(${ex}, -2)`}>
              <g transform={`scale(1, ${blink ? 0.1 : expression === "surprise" || expression === "scared" ? 1.15 : 1})`}>
                <ellipse cx="0" cy="0" rx="12" ry="13" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.8" />
                <circle cx="1.5" cy="1" r="6.5" fill="#1b1410" />
                <circle cx="3" cy="-2" r="2.2" fill="#ffffff" />
              </g>
              <path
                d="M -13 -18 Q 0 -24 13 -18"
                fill="none"
                stroke="#1b1410"
                strokeWidth="3.8"
                strokeLinecap="round"
                transform={`translate(0, ${expression === "surprise" || expression === "scared" ? -6 : 0}) rotate(${expression === "scared" ? (i === 0 ? -12 : 12) : 0})`}
              />
            </g>
          ))}
          <path d="M 0 4 Q 6 14 -2 18" fill="none" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
          {/* Mouth */}
          {mouthOpen > 0.14 ? (
            <ellipse cx="0" cy="34" rx={11 + mouthOpen * 4} ry={4 + mouthOpen * 10} fill="#6e1a1a" stroke={OUTLINE} strokeWidth="2.5" />
          ) : expression === "surprise" || expression === "scared" ? (
            <ellipse cx="0" cy="34" rx="9" ry="11" fill="#6e1a1a" stroke={OUTLINE} strokeWidth="2.5" />
          ) : (
            <path d="M -16 28 Q 0 42 16 28" fill="none" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
          )}
        </g>
      </g>
    </g>
  );
};
