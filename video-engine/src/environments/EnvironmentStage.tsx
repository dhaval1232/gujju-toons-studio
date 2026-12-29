import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { EnvironmentType, TimeOfDay } from "../types/story";

interface EnvironmentStageProps {
  environment: EnvironmentType;
  environmentVariant?: "normal" | "drought" | "rain" | "lush";
  timeOfDay: TimeOfDay;
  cameraOffsetX?: number;
  width: number;
  height: number;
}

const SKY_PALETTES: Record<TimeOfDay, { top: string; mid: string; bot: string; sun: string }> = {
  dawn: { top: "#5c4d68", mid: "#d89c60", bot: "#f7e1b5", sun: "#fff5d6" },
  day: { top: "#6da9d2", mid: "#b7d9e8", bot: "#f5e3be", sun: "#fff9e6" },
  sunset: { top: "#4a2545", mid: "#d96b43", bot: "#f7c873", sun: "#ffe082" },
  night: { top: "#0b132b", mid: "#1c2541", bot: "#3a506b", sun: "#eef4ff" },
  divine: { top: "#8e4a1b", mid: "#e8a838", bot: "#fff3c4", sun: "#ffffff" },
};

export const EnvironmentStage: React.FC<EnvironmentStageProps> = ({
  environment,
  environmentVariant = "normal",
  timeOfDay,
  cameraOffsetX = 0,
  width,
  height,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const isDrought = environmentVariant === "drought";
  const isRain = environmentVariant === "rain";
  const isLush = environmentVariant === "lush" || isRain;

  const baseSky = SKY_PALETTES[timeOfDay] || SKY_PALETTES.dawn;
  const sky = isDrought
    ? { top: "#c75b12", mid: "#e89238", bot: "#f8d48c", sun: "#fff3b0" }
    : isRain
      ? { top: "#1c2833", mid: "#2e4053", bot: "#566573", sun: "#dce6f1" }
      : baseSky;
  const cloudDrift1 = ((t * 14) % 1300) - 180;
  const cloudDrift2 = ((t * 9 + 450) % 1300) - 180;
  const bellSwing = Math.sin(t * 2.8) * 6;
  const flagWave = Math.sin(t * 5.2) * 8;
  const diyaFlicker = 0.85 + 0.15 * Math.sin(t * 12);
  const treeSway = Math.sin(t * (isRain ? 3.2 : 1.4)) * (isRain ? 4.2 : 2.2);

  const isNight = timeOfDay === "night";
  const lightningFlash =
    isRain && ((Math.floor(frame) % 68 >= 0 && Math.floor(frame) % 68 <= 2) || Math.floor(frame) % 115 === 0)
      ? 0.34
      : 0;

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 1080 1920"
      preserveAspectRatio="xMidYMid slice"
      style={{ position: "absolute", inset: 0 }}
    >
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky.top} />
          <stop offset="52%" stopColor={sky.mid} />
          <stop offset="100%" stopColor={sky.bot} />
        </linearGradient>
        <radialGradient id="sunGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={sky.sun} stopOpacity="0.95" />
          <stop offset="45%" stopColor={sky.sun} stopOpacity="0.35" />
          <stop offset="100%" stopColor={sky.sun} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sunBeam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff8d6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fff8d6" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="groundWarm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isNight ? "#1b2824" : isDrought ? "#c88d4b" : "#b88b58"} />
          <stop offset="100%" stopColor={isNight ? "#0d1412" : isDrought ? "#8a5320" : "#6c4829"} />
        </linearGradient>
        <linearGradient id="groundLush" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isNight ? "#1e3a28" : isDrought ? "#b58b4e" : isLush ? "#4e9a2e" : "#6f9f49"} />
          <stop offset="100%" stopColor={isNight ? "#102016" : isDrought ? "#7b5122" : isLush ? "#255e16" : "#3a5e22"} />
        </linearGradient>
        <radialGradient id="vignette" cx="50%" cy="50%" r="65%">
          <stop offset="55%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(18,8,2,0.45)" />
        </radialGradient>
      </defs>

      {/* LAYER 1: SKY */}
      <rect x="0" y="0" width="1080" height="1920" fill="url(#skyGrad)" />

      {/* Stars at night */}
      {isNight && (
        <g fill="#ffffff" opacity="0.75">
          {[
            [140, 180],
            [290, 120],
            [480, 220],
            [720, 140],
            [910, 240],
            [630, 95],
            [180, 340],
            [860, 360],
          ].map(([sx, sy], i) => (
            <circle key={i} cx={sx} cy={sy} r={(i % 2) + 2} opacity={0.5 + 0.5 * Math.sin(t * 2 + i)} />
          ))}
        </g>
      )}

      {/* Sun / Moon + Glow (hidden during heavy rain) */}
      {!isRain && (
        <g transform={`translate(${760 + cameraOffsetX * 0.15}, 320)`}>
          <circle cx="0" cy="0" r={isDrought ? 250 : 190} fill="url(#sunGlow)" />
          <circle cx="0" cy="0" r={isDrought ? 74 : 56} fill={sky.sun} opacity="0.92" />
        </g>
      )}

      {/* Drifting Clouds */}
      {!isNight && !isRain && (
        <g opacity="0.55" fill="#fff7e6">
          <g transform={`translate(${cloudDrift1}, 250)`}>
            <ellipse cx="0" cy="0" rx="110" ry="34" />
            <ellipse cx="-55" cy="12" rx="70" ry="26" />
            <ellipse cx="62" cy="10" rx="78" ry="28" />
          </g>
          <g transform={`translate(${cloudDrift2}, 410) scale(0.8)`}>
            <ellipse cx="0" cy="0" rx="120" ry="36" />
            <ellipse cx="-60" cy="14" rx="75" ry="26" />
            <ellipse cx="65" cy="10" rx="75" ry="26" />
          </g>
        </g>
      )}

      {/* Heavy Dark Storm Clouds + Lightning Bolt for Rain Scene */}
      {isRain && (
        <g>
          <g fill="#23303d" opacity="0.94" transform={`translate(${(t * 16) % 240 - 120}, 0)`}>
            <ellipse cx="180" cy="180" rx="220" ry="95" />
            <ellipse cx="460" cy="150" rx="260" ry="110" />
            <ellipse cx="780" cy="190" rx="250" ry="100" />
            <ellipse cx="1020" cy="160" rx="200" ry="90" />
          </g>
          <g fill="#34495e" opacity="0.88" transform={`translate(${-(t * 10) % 180 + 90}, 30)`}>
            <ellipse cx="260" cy="270" rx="200" ry="70" />
            <ellipse cx="640" cy="255" rx="230" ry="78" />
            <ellipse cx="940" cy="290" rx="190" ry="66" />
          </g>
          {lightningFlash > 0 && (
            <path
              d="M 560 220 L 515 390 L 575 395 L 520 590 L 635 360 L 575 352 L 620 220 Z"
              fill="#fffde7"
              opacity="0.92"
            />
          )}
        </g>
      )}

      {/* LAYER 2: DISTANT HILLS (Parallax) */}
      <g transform={`translate(${cameraOffsetX * 0.25}, 0)`}>
        <path
          d="M -120 1080 Q 180 860 440 1040 Q 720 840 1200 1070 L 1200 1300 L -120 1300 Z"
          fill={isNight ? "#1b2838" : "#9c7a5b"}
          opacity="0.6"
        />
        <path
          d="M -120 1120 Q 260 950 560 1100 Q 860 920 1200 1120 L 1200 1320 L -120 1320 Z"
          fill={isNight ? "#14202e" : "#806146"}
          opacity="0.75"
        />
      </g>

      {/* LAYER 3: MIDGROUND ARCHITECTURE & PROPS */}
      <g transform={`translate(${cameraOffsetX * 0.55}, 0)`}>
        {(environment === "temple" || environment === "ashram") && (
          <g transform="translate(540, 1080)">
            {/* Temple Base & Steps */}
            <rect x="-380" y="-40" width="760" height="120" fill="#d7b382" stroke="#3e2723" strokeWidth="4" />
            <rect x="-420" y="60" width="840" height="36" fill="#c29b68" stroke="#3e2723" strokeWidth="4" />
            {/* Main Shikhar */}
            <path
              d="M -160 -40 L -90 -380 L 0 -460 L 90 -380 L 160 -40 Z"
              fill="#e3bd89"
              stroke="#3e2723"
              strokeWidth="4"
            />
            <path
              d="M -360 -40 L -310 -275 L -260 -40 Z"
              fill="#d5ac76"
              stroke="#3e2723"
              strokeWidth="3.5"
            />
            <path
              d="M 260 -40 L 310 -275 L 360 -40 Z"
              fill="#d5ac76"
              stroke="#3e2723"
              strokeWidth="3.5"
            />
            {/* Temple Shikhar Horizontal Tier Mouldings */}
            <line x1="-132" y1="-150" x2="132" y2="-150" stroke="#a67c52" strokeWidth="5" />
            <line x1="-108" y1="-250" x2="108" y2="-250" stroke="#a67c52" strokeWidth="5" />
            <line x1="-82" y1="-345" x2="82" y2="-345" stroke="#a67c52" strokeWidth="5" />
            {/* Kalash & Fluttering Flag */}
            <circle cx="0" cy="-476" r="16" fill="#f4d03f" stroke="#3e2723" strokeWidth="3" />
            <line x1="0" y1="-492" x2="0" y2="-565" stroke="#3e2723" strokeWidth="4" />
            <path
              d={`M 0 -562 Q 48 ${-550 + flagWave} 96 -540 Q 48 ${-524 + flagWave} 0 -518 Z`}
              fill="#e65100"
              stroke="#3e2723"
              strokeWidth="2.5"
            />
            {/* Mandap Arch & Garbhagriha */}
            <path
              d="M -90 60 L -90 -110 Q 0 -185 90 -110 L 90 60 Z"
              fill="#4e2715"
              stroke="#3e2723"
              strokeWidth="4"
            />
            {/* Swinging Brass Bell */}
            <g transform={`translate(0, -142) rotate(${bellSwing})`}>
              <line x1="0" y1="0" x2="0" y2="34" stroke="#5d4037" strokeWidth="4" />
              <path d="M -18 54 Q -16 32 0 32 Q 16 32 18 54 Z" fill="#f1c40f" stroke="#3e2723" strokeWidth="2.5" />
              <circle cx="0" cy="56" r="5" fill="#b7950b" />
            </g>
            {/* Flickering Diyas */}
            {[-145, 145].map((dx) => (
              <g key={dx} transform={`translate(${dx}, 52)`}>
                <path d="M -18 0 Q 0 18 18 0 Z" fill="#b9770e" stroke="#3e2723" strokeWidth="2.5" />
                <ellipse cx="0" cy="-14" rx={7 * diyaFlicker} ry={15 * diyaFlicker} fill="#ff9800" />
                <ellipse cx="0" cy="-12" rx={3.5 * diyaFlicker} ry={8 * diyaFlicker} fill="#fff59d" />
              </g>
            ))}
          </g>
        )}

        {(environment === "village" || environment === "farm" || environment === "market") && (
          <g>
            {/* Left Framing Banyan/Neem Tree (never behind center character) */}
            <g transform={`translate(115, 1100) rotate(${treeSway * 0.4})`}>
              <path
                d="M -24 50 Q -14 -140 -10 -270 L 16 -270 Q 20 -140 28 50 Z"
                fill="#5d4037"
                stroke="#2c1810"
                strokeWidth="3.5"
              />
              <ellipse cx="-55" cy="-275" rx="105" ry="68" fill={isNight ? "#1b3b24" : isDrought ? "#9d7f46" : isLush ? "#3a8f28" : "#4d8232"} stroke="#2c1810" strokeWidth="3.5" />
              <ellipse cx="62" cy="-265" rx="98" ry="62" fill={isNight ? "#1e4229" : isDrought ? "#8f6f3b" : isLush ? "#4ca832" : "#629b41"} stroke="#2c1810" strokeWidth="3.5" />
              <ellipse cx="4" cy="-330" rx="112" ry="72" fill={isNight ? "#224a2e" : isDrought ? "#b09052" : isLush ? "#5dc03d" : "#76ad44"} stroke="#2c1810" strokeWidth="3.5" />
            </g>

            {/* Left Mud Hut with Detailed Thatched Roof & Earthen Pots */}
            <g transform="translate(230, 1085)">
              <rect x="-145" y="-120" width="290" height="135" fill="#f2e5cf" stroke="#3e2723" strokeWidth="3.5" />
              {/* Thatched Roof + Ridge */}
              <polygon points="-172,-118 172,-118 130,-218 -130,-218" fill="#b96d40" stroke="#3e2723" strokeWidth="3.5" />
              <line x1="-130" y1="-218" x2="130" y2="-218" stroke="#6d3b1e" strokeWidth="8" strokeLinecap="round" />
              <path d="M -140 -168 L 140 -168" stroke="#8d4e2a" strokeWidth="3" strokeDasharray="10 8" />
              {/* Wooden Door & Window */}
              <path d="M -32 15 L -32 -70 Q 0 -84 32 -70 L 32 15 Z" fill="#6d4c41" stroke="#3e2723" strokeWidth="3" />
              <rect x="64" y="-76" width="46" height="44" rx="4" fill="#4e342e" stroke="#3e2723" strokeWidth="3" />
              <line x1="87" y1="-76" x2="87" y2="-32" stroke="#d7ccc8" strokeWidth="2.5" />
              {/* Earthen Pots (Matla) */}
              <ellipse cx="-88" cy="2" rx="18" ry="16" fill="#c86d44" stroke="#3e2723" strokeWidth="2.5" />
              <ellipse cx="-88" cy="-14" rx="10" ry="4" fill="#8d4e2a" stroke="#3e2723" strokeWidth="2" />
            </g>

            {/* Right Hut & Stone Well */}
            <g transform="translate(865, 1085)">
              <rect x="-140" y="-115" width="280" height="130" fill="#eadbc2" stroke="#3e2723" strokeWidth="3.5" />
              <polygon points="-165,-113 165,-113 125,-205 -125,-205" fill="#a85f34" stroke="#3e2723" strokeWidth="3.5" />
              <line x1="-125" y1="-205" x2="125" y2="-205" stroke="#5d3218" strokeWidth="7" strokeLinecap="round" />
              <path d="M -30 15 L -30 -68 Q 0 -82 30 -68 L 30 15 Z" fill="#6d4c41" stroke="#3e2723" strokeWidth="3" />
            </g>

            {/* Distant Right Tree */}
            <g transform={`translate(990, 1105) rotate(${-treeSway * 0.35})`}>
              <path d="M -16 30 Q -10 -90 -6 -190 L 10 -190 Q 14 -90 20 30 Z" fill="#5d4037" stroke="#2c1810" strokeWidth="3" />
              <ellipse cx="0" cy="-215" rx="85" ry="56" fill={isNight ? "#1b3b24" : "#5a8f3d"} stroke="#2c1810" strokeWidth="3" />
            </g>

            {/* Horizon Bushes */}
            <g fill={isNight ? "#183320" : "#558b2f"} stroke="#2c1810" strokeWidth="2.8">
              <ellipse cx="380" cy="1115" rx="48" ry="24" />
              <ellipse cx="425" cy="1120" rx="34" ry="18" />
              <ellipse cx="695" cy="1118" rx="44" ry="22" />
            </g>

            {/* Village Stone Well */}
            <g transform="translate(835, 1215)">
              <ellipse cx="0" cy="0" rx="98" ry="24" fill="#8d7b68" stroke="#3e2723" strokeWidth="3.2" />
              <rect x="-98" y="0" width="196" height="54" fill="#a1887f" stroke="#3e2723" strokeWidth="3.2" />
              <ellipse cx="0" cy="0" rx="70" ry="15" fill="#2c1e16" />
              <line x1="-74" y1="0" x2="-74" y2="-125" stroke="#5d4037" strokeWidth="9" />
              <line x1="74" y1="0" x2="74" y2="-125" stroke="#5d4037" strokeWidth="9" />
              <line x1="-88" y1="-120" x2="88" y2="-120" stroke="#4e342e" strokeWidth="11" />
              <line x1="0" y1="-120" x2="0" y2="-50" stroke="#3e2723" strokeWidth="3.2" />
              <polygon points="-16,-50 16,-50 12,-20 -12,-20" fill="#90a4ae" stroke="#2c1810" strokeWidth="2.6" />
            </g>
          </g>
        )}

        {(environment === "forest" || environment === "night_jungle") && (
          <g>
            {[170, 540, 910].map((tx, idx) => (
              <g key={tx} transform={`translate(${tx}, 1110) rotate(${treeSway * (idx % 2 === 0 ? 0.5 : -0.4)})`}>
                <path
                  d="M -28 60 Q -18 -140 -10 -310 L 16 -310 Q 22 -140 34 60 Z"
                  fill={isNight ? "#241914" : "#4e342e"}
                  stroke="#1a0f0a"
                  strokeWidth="3.5"
                />
                <ellipse cx="-68" cy="-310" rx="110" ry="70" fill={isNight ? "#152b1f" : "#33691e"} stroke="#1a0f0a" strokeWidth="3.5" />
                <ellipse cx="68" cy="-300" rx="105" ry="66" fill={isNight ? "#1b3626" : "#558b2f"} stroke="#1a0f0a" strokeWidth="3.5" />
                <ellipse cx="0" cy="-360" rx="120" ry="74" fill={isNight ? "#20402d" : "#689f38"} stroke="#1a0f0a" strokeWidth="3.5" />
              </g>
            ))}
          </g>
        )}

        {environment === "palace" && (
          <g transform="translate(540, 1080)">
            <rect x="-460" y="-360" width="920" height="440" fill="#f2d9b1" stroke="#3e2723" strokeWidth="4" />
            {[-340, -170, 170, 340].map((px) => (
              <rect key={px} x={px - 22} y="-340" width="44" height="420" fill="#d4a359" stroke="#3e2723" strokeWidth="3.5" />
            ))}
            <path d="M -140 80 L -140 -180 Q 0 -290 140 -180 L 140 80 Z" fill="#6b1d24" stroke="#3e2723" strokeWidth="4" />
          </g>
        )}

        {environment === "river" && (
          <g transform="translate(0, 1140)">
            <rect x="0" y="0" width="1080" height="320" fill={isNight ? "#1b3b5a" : "#2980b9"} />
            {[40, 110, 180, 250].map((ry, i) => (
              <path
                key={ry}
                d={`M -60 ${ry} Q 240 ${ry - 14} 540 ${ry} T 1140 ${ry}`}
                fill="none"
                stroke="#d6eaf8"
                strokeWidth="4"
                opacity="0.45"
                transform={`translate(${Math.sin(t * 2 + i) * 35}, 0)`}
              />
            ))}
          </g>
        )}
      </g>

      {/* LAYER 4: GROUND PLANE */}
      <rect
        x="0"
        y="1120"
        width="1080"
        height="800"
        fill={isLush || environment === "farm" || environment === "forest" || environment === "night_jungle" ? "url(#groundLush)" : "url(#groundWarm)"}
      />

      {/* Cracked earth / courtyard tiles texture */}
      {environment !== "river" && !isLush && (
        <g stroke={isDrought ? "rgba(58, 28, 8, 0.58)" : "rgba(42, 22, 10, 0.25)"} strokeWidth={isDrought ? 4.5 : 3} fill="none">
          <path d="M 80 1240 L 220 1320 L 390 1270 L 540 1360 L 760 1280 L 960 1340" />
          <path d="M 140 1480 L 320 1420 L 510 1510 L 720 1440 L 910 1520" />
          <path d="M 220 1320 L 180 1460 M 540 1360 L 510 1510 M 760 1280 L 720 1440" />
          {isDrought && (
            <>
              <path d="M 60 1380 L 190 1410 L 270 1530" />
              <path d="M 390 1270 L 450 1400 L 610 1390 L 690 1520" />
              <path d="M 810 1190 L 770 1330 L 890 1430" />
            </>
          )}
        </g>
      )}

      {/* LAYER 4.5: FOREGROUND FRAMING BUSHES */}
      <g fill={isNight ? "#122618" : isDrought ? "#8a6d3b" : "#447326"} stroke="#1e120a" strokeWidth="3">
        <ellipse cx="45" cy="1440" rx="85" ry="42" />
        <ellipse cx="120" cy="1455" rx="60" ry="30" />
        <ellipse cx="1035" cy="1440" rx="85" ry="42" />
        <ellipse cx="960" cy="1455" rx="60" ry="30" />
      </g>

      {/* LAYER 5: VOLUMETRIC SUNBEAMS, LIGHTNING FLASH & VIGNETTE */}
      {!isNight && !isRain && (
        <g opacity="0.48">
          <polygon points="760,320 1080,1450 480,1450" fill="url(#sunBeam)" />
          <polygon points="760,320 560,1450 180,1450" fill="url(#sunBeam)" />
        </g>
      )}

      {lightningFlash > 0 && (
        <rect x="0" y="0" width="1080" height="1920" fill="#e8f4ff" opacity={lightningFlash} />
      )}

      <rect x="0" y="0" width="1080" height="1920" fill="url(#vignette)" />
    </svg>
  );
};
