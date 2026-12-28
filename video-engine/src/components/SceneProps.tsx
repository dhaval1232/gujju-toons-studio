import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

interface ScenePropsLayerProps {
  propsList?: string[];
  hasCharacters: boolean;
}

const OUTLINE = "#2c1810";

export const ScenePropsLayer: React.FC<ScenePropsLayerProps> = ({
  propsList = [],
  hasCharacters,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  if (!propsList || propsList.length === 0) return null;

  const bob = Math.sin(t * 3.1) * 4;
  const peck = Math.sin(t * 4.5) * 8;
  const shimmer = 0.75 + 0.25 * Math.sin(t * 5);
  const tailWag = Math.sin(t * 8) * 14;
  const snakeSlither = Math.sin(t * 3.5) * 10;

  return (
    <g>
      {propsList.map((prop, idx) => {
        // Position props cleanly in foreground left/right/center without colliding with subtitles
        const slotX =
          propsList.length === 1
            ? hasCharacters
              ? 780
              : 540
            : idx === 0
              ? 280
              : idx === 1
                ? 780
                : 540;
        const slotY = 1320;

        if (prop === "hen") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY + bob * 0.5}) scale(1.25)`}>
              <ellipse cx="0" cy="22" rx="46" ry="11" fill="rgba(22,10,4,0.28)" />
              {/* Legs */}
              <path d="M -10 8 L -14 22 M -14 22 L -24 24 M -14 22 L -6 25" stroke="#d35400" strokeWidth="4" strokeLinecap="round" />
              <path d="M 10 8 L 12 22 M 12 22 L 2 24 M 12 22 L 20 25" stroke="#d35400" strokeWidth="4" strokeLinecap="round" />
              {/* Tail feathers */}
              <path d="M 28 -18 Q 62 -52 56 -12 Q 68 -32 58 0 Q 52 10 30 4 Z" fill="#b75e1c" stroke={OUTLINE} strokeWidth="3" />
              {/* Plump Body */}
              <ellipse cx="0" cy="-12" rx="38" ry="26" fill="#f5d08a" stroke={OUTLINE} strokeWidth="3.2" />
              {/* Wing */}
              <path d="M -12 -18 Q 16 -24 24 -4 Q 10 10 -16 2 Z" fill="#e0a958" stroke={OUTLINE} strokeWidth="2.8" />
              {/* Neck & Head */}
              <g transform={`translate(-28, -28) rotate(${peck})`}>
                <circle cx="0" cy="0" r="18" fill="#f5d08a" stroke={OUTLINE} strokeWidth="3" />
                {/* Red Comb */}
                <path d="M -6 -16 Q -2 -28 4 -18 Q 10 -28 14 -14 Z" fill="#c0392b" stroke={OUTLINE} strokeWidth="2.2" />
                {/* Wattle */}
                <ellipse cx="-8" cy="12" rx="5" ry="7" fill="#c0392b" stroke={OUTLINE} strokeWidth="2" />
                {/* Beak */}
                <polygon points="-16,-3 -30,2 -16,7" fill="#e67e22" stroke={OUTLINE} strokeWidth="2.4" />
                {/* Eye */}
                <circle cx="-6" cy="-4" r="4" fill="#1a0f0a" />
                <circle cx="-7" cy="-5" r="1.4" fill="#ffffff" />
              </g>
            </g>
          );
        }

        if (prop === "golden_egg") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY - 8 + bob}) scale(1.25)`}>
              {/* Divine Golden Aura */}
              <circle cx="0" cy="-18" r="56" fill="#ffd54f" opacity={0.28 * shimmer} />
              <circle cx="0" cy="-18" r="38" fill="#ffe082" opacity={0.42 * shimmer} />
              {/* Nest */}
              <ellipse cx="0" cy="8" rx="44" ry="14" fill="#8d5524" stroke={OUTLINE} strokeWidth="3" />
              <path d="M -36 6 Q -18 16 0 10 Q 18 16 36 6" fill="none" stroke="#c68642" strokeWidth="4" />
              {/* Golden Egg */}
              <defs>
                <radialGradient id={`goldEgg_${idx}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#fff9c4" />
                  <stop offset="45%" stopColor="#ffd54f" />
                  <stop offset="100%" stopColor="#d48806" />
                </radialGradient>
              </defs>
              <path
                d="M 0 -52 C 18 -52 26 -24 26 -6 C 26 10 14 16 0 16 C -14 16 -26 10 -26 -6 C -26 -24 -18 -52 0 -52 Z"
                fill={`url(#goldEgg_${idx})`}
                stroke={OUTLINE}
                strokeWidth="3.2"
              />
              {/* Sparkle star */}
              <path
                d="M -14 -34 L -10 -26 L -2 -22 L -10 -18 L -14 -10 L -18 -18 L -26 -22 L -18 -26 Z"
                fill="#ffffff"
                opacity={shimmer}
              />
            </g>
          );
        }

        if (prop === "dog") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY + bob * 0.4}) scale(1.2)`}>
              <ellipse cx="0" cy="24" rx="52" ry="11" fill="rgba(22,10,4,0.28)" />
              {/* Tail */}
              <path
                d={`M 34 -18 Q ${58 + tailWag * 0.5} -46 ${46 + tailWag * 0.4} -58`}
                fill="none"
                stroke="#b97745"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Body */}
              <ellipse cx="6" cy="-10" rx="38" ry="22" fill="#c68642" stroke={OUTLINE} strokeWidth="3.2" />
              {/* Legs */}
              <rect x="-24" y="4" width="11" height="22" rx="5" fill="#b97745" stroke={OUTLINE} strokeWidth="2.8" />
              <rect x="20" y="4" width="11" height="22" rx="5" fill="#b97745" stroke={OUTLINE} strokeWidth="2.8" />
              {/* Head */}
              <g transform="translate(-30, -30)">
                <circle cx="0" cy="0" r="20" fill="#d49556" stroke={OUTLINE} strokeWidth="3" />
                {/* Floppy Ear */}
                <ellipse cx="10" cy="-2" rx="7" ry="14" fill="#784212" stroke={OUTLINE} strokeWidth="2.5" transform="rotate(-15 10 -2)" />
                {/* Snout */}
                <ellipse cx="-16" cy="4" rx="11" ry="8" fill="#f0c896" stroke={OUTLINE} strokeWidth="2.5" />
                <circle cx="-24" cy="1" r="4.5" fill="#1a0f0a" />
                {/* Eye */}
                <circle cx="-6" cy="-5" r="3.8" fill="#1a0f0a" />
                <circle cx="-7" cy="-6" r="1.3" fill="#ffffff" />
              </g>
            </g>
          );
        }

        if (prop === "cow") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY - 25}) scale(1.28)`}>
              <ellipse cx="0" cy="42" rx="68" ry="14" fill="rgba(22,10,4,0.28)" />
              <rect x="-42" y="10" width="14" height="34" rx="6" fill="#f5efe6" stroke={OUTLINE} strokeWidth="3" />
              <rect x="26" y="10" width="14" height="34" rx="6" fill="#f5efe6" stroke={OUTLINE} strokeWidth="3" />
              <ellipse cx="0" cy="-10" rx="56" ry="32" fill="#fbf8f3" stroke={OUTLINE} strokeWidth="3.2" />
              <ellipse cx="16" cy="-14" rx="18" ry="13" fill="#5d4037" opacity="0.85" />
              <g transform="translate(-52, -30)">
                <path d="M -8 -18 Q -18 -32 -4 -26" fill="none" stroke="#d7ccc8" strokeWidth="5" strokeLinecap="round" />
                <path d="M 10 -18 Q 20 -32 6 -26" fill="none" stroke="#d7ccc8" strokeWidth="5" strokeLinecap="round" />
                <ellipse cx="0" cy="0" rx="22" ry="20" fill="#fbf8f3" stroke={OUTLINE} strokeWidth="3" />
                <ellipse cx="-10" cy="10" rx="13" ry="9" fill="#f5b7b1" stroke={OUTLINE} strokeWidth="2.4" />
                <circle cx="-6" cy="-4" r="3.8" fill="#1a0f0a" />
              </g>
            </g>
          );
        }

        if (prop === "snake") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY + 8}) scale(1.2)`}>
              <path
                d={`M -60 12 Q -30 ${-16 + snakeSlither} 0 10 Q 30 ${28 - snakeSlither} 55 -8`}
                fill="none"
                stroke="#2e7d32"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <path
                d={`M -60 12 Q -30 ${-16 + snakeSlither} 0 10 Q 30 ${28 - snakeSlither} 55 -8`}
                fill="none"
                stroke={OUTLINE}
                strokeWidth="3"
                strokeLinecap="round"
              />
              {/* Cobra Hood */}
              <g transform="translate(56, -24)">
                <ellipse cx="0" cy="0" rx="16" ry="22" fill="#388e3c" stroke={OUTLINE} strokeWidth="3" />
                <circle cx="-5" cy="-6" r="3" fill="#ffeb3b" />
                <circle cx="5" cy="-6" r="3" fill="#ffeb3b" />
                <path d="M 0 14 L -4 26 M 0 14 L 4 26" stroke="#e53935" strokeWidth="2.4" />
              </g>
            </g>
          );
        }

        if (prop === "roti") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY - 20 + bob}) scale(1.2)`}>
              <ellipse cx="0" cy="14" rx="44" ry="12" fill="#b7950b" stroke={OUTLINE} strokeWidth="3" />
              <ellipse cx="0" cy="6" rx="28" ry="10" fill="#f5cba7" stroke={OUTLINE} strokeWidth="2.6" />
              <ellipse cx="4" cy="-2" rx="26" ry="9" fill="#fad7a0" stroke={OUTLINE} strokeWidth="2.6" />
              <circle cx="-6" cy="-2" r="2.5" fill="#8d5524" />
              <circle cx="8" cy="-4" r="2" fill="#8d5524" />
            </g>
          );
        }

        if (prop === "pot_gold") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY + bob * 0.4}) scale(1.25)`}>
              <ellipse cx="0" cy="22" rx="44" ry="10" fill="rgba(22,10,4,0.28)" />
              <ellipse cx="0" cy="-2" rx="34" ry="28" fill="#a04000" stroke={OUTLINE} strokeWidth="3.2" />
              <ellipse cx="0" cy="-24" rx="26" ry="8" fill="#f4d03f" stroke={OUTLINE} strokeWidth="2.8" />
              {[-12, 0, 12, -6, 8].map((cx, i) => (
                <circle key={i} cx={cx} cy={-26 - (i % 2) * 5} r="6.5" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2" />
              ))}
            </g>
          );
        }

        if (prop === "magic_mirror") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY - 40 + bob}) scale(1.2)`}>
              <ellipse cx="0" cy="0" rx="34" ry="48" fill="#d4ac0d" stroke={OUTLINE} strokeWidth="3.5" />
              <ellipse cx="0" cy="0" rx="24" ry="38" fill="#85c1e9" stroke={OUTLINE} strokeWidth="2.5" />
              <path d="M -12 -18 L 8 10 M -4 -24 L 14 2" stroke="#ffffff" strokeWidth="3.5" opacity={shimmer} strokeLinecap="round" />
              <rect x="-6" y="46" width="12" height="30" rx="5" fill="#b7950b" stroke={OUTLINE} strokeWidth="2.8" />
            </g>
          );
        }

        if (prop === "diya") {
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${slotX}, ${slotY + 4}) scale(1.3)`}>
              <circle cx="0" cy="-24" r="34" fill="#ff9800" opacity={0.25 * shimmer} />
              <path d="M -28 0 Q 0 26 28 0 Z" fill="#b9770e" stroke={OUTLINE} strokeWidth="3" />
              <ellipse cx="0" cy="-18" rx={8 * shimmer} ry={18 * shimmer} fill="#ff9800" />
              <ellipse cx="0" cy="-15" rx={4 * shimmer} ry={10 * shimmer} fill="#fff59d" />
            </g>
          );
        }

        return null;
      })}
    </g>
  );
};
