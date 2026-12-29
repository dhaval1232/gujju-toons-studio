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

        if (prop === "magic_well") {
          const wellX = hasCharacters ? 540 : 540;
          const wellY = 1235;
          const glowPulse = 0.65 + 0.35 * Math.sin(t * 3.8);
          return (
            <g key={`${prop}-${idx}`} transform={`translate(${wellX}, ${wellY})`}>
              <defs>
                <radialGradient id="magicWellAura" cx="50%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="#fff59d" stopOpacity="0.9" />
                  <stop offset="35%" stopColor="#ffd54f" stopOpacity="0.55" />
                  <stop offset="70%" stopColor="#4dd0e1" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#4dd0e1" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="magicBeam" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="#80deea" stopOpacity="0.65" />
                  <stop offset="45%" stopColor="#ffe082" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#fff9c4" stopOpacity="0" />
                </linearGradient>
              </defs>

              {/* Soft Ground Shadow */}
              <ellipse cx="0" cy="118" rx="185" ry="34" fill="rgba(18, 8, 2, 0.42)" />

              {/* Rising Magical Light Beam */}
              <polygon
                points="-118,-15 118,-15 215,-560 -215,-560"
                fill="url(#magicBeam)"
                opacity={0.78 * glowPulse}
              />

              {/* Radial Golden-Cyan Magical Aura */}
              <circle cx="0" cy="-70" r={230 + 18 * Math.sin(t * 2.6)} fill="url(#magicWellAura)" opacity={0.72 * glowPulse} />

              {/* Wooden Roof Posts */}
              <rect x="-126" y="-238" width="22" height="238" rx="5" fill="#5d4037" stroke={OUTLINE} strokeWidth="3.5" />
              <rect x="104" y="-238" width="22" height="238" rx="5" fill="#5d4037" stroke={OUTLINE} strokeWidth="3.5" />
              {/* Wooden Crossbeam + Pulley + Rope */}
              <rect x="-148" y="-244" width="296" height="22" rx="6" fill="#4e342e" stroke={OUTLINE} strokeWidth="3.5" />
              <polygon points="-172,-232 172,-232 0,-326" fill="#8d4e2a" stroke={OUTLINE} strokeWidth="4" />
              <line x1="-130" y1="-255" x2="130" y2="-255" stroke="#c68642" strokeWidth="4" strokeDasharray="10 8" />
              <circle cx="0" cy="-214" r="16" fill="#d4ac0d" stroke={OUTLINE} strokeWidth="3" />
              <line x1="0" y1="-198" x2="0" y2="-75" stroke="#d7ccc8" strokeWidth="4" />
              {/* Brass Bucket hovering subtly */}
              <g transform={`translate(0, ${-72 + bob * 0.9})`}>
                <polygon points="-24,0 24,0 18,36 -18,36" fill="#f4d03f" stroke={OUTLINE} strokeWidth="3" />
                <path d="M -22 0 Q 0 -22 22 0" fill="none" stroke={OUTLINE} strokeWidth="3" />
              </g>

              {/* Stone Well Masonry Cylinder */}
              <path
                d="M -146 0 L -146 108 Q 0 144 146 108 L 146 0 Z"
                fill="#8d7b68"
                stroke={OUTLINE}
                strokeWidth="4"
              />
              {/* Brick Courses */}
              <path d="M -146 36 Q 0 64 146 36" fill="none" stroke="#5d4c3e" strokeWidth="3.5" />
              <path d="M -146 72 Q 0 100 146 72" fill="none" stroke="#5d4c3e" strokeWidth="3.5" />
              <line x1="-70" y1="8" x2="-70" y2="46" stroke="#5d4c3e" strokeWidth="3" />
              <line x1="65" y1="10" x2="65" y2="48" stroke="#5d4c3e" strokeWidth="3" />
              <line x1="0" y1="50" x2="0" y2="88" stroke="#5d4c3e" strokeWidth="3" />

              {/* Golden Glowing Rim & Magical Water Surface */}
              <ellipse cx="0" cy="0" rx="154" ry="38" fill="#b7950b" stroke={OUTLINE} strokeWidth="4" />
              <ellipse cx="0" cy="0" rx="126" ry="26" fill="#00acc1" stroke="#fff59d" strokeWidth="3.5" />
              <ellipse
                cx="0"
                cy="0"
                rx={86 + 14 * Math.sin(t * 4.2)}
                ry={16 + 4 * Math.sin(t * 4.2)}
                fill="#80deea"
                opacity={0.75 * glowPulse}
              />
              <ellipse cx="0" cy="0" rx="44" ry="9" fill="#fff9c4" opacity={0.9 * glowPulse} />

              {/* Floating Magical Sparkle Stars */}
              {[
                [-95, -95],
                [105, -135],
                [-55, -195],
                [72, -62],
                [0, -145],
              ].map(([sx, sy], si) => {
                const sc = 0.65 + 0.45 * Math.sin(t * 5.2 + si * 1.3);
                return (
                  <g
                    key={si}
                    transform={`translate(${sx}, ${sy + Math.sin(t * 2.2 + si) * 14}) scale(${sc})`}
                    opacity={0.85}
                  >
                    <path
                      d="M 0 -16 L 4 -4 L 16 0 L 4 4 L 0 16 L -4 4 L -16 0 L -4 -4 Z"
                      fill="#fff59d"
                      stroke="#f57f17"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              })}
            </g>
          );
        }

        if (prop === "empty_pots") {
          return (
            <g key={`${prop}-${idx}`} transform="translate(540, 1345)">
              {/* Standing empty matla */}
              <g transform="translate(-85, 0)">
                <ellipse cx="0" cy="36" rx="46" ry="12" fill="rgba(22,10,4,0.32)" />
                <ellipse cx="0" cy="0" rx="40" ry="34" fill="#c86d44" stroke={OUTLINE} strokeWidth="3.5" />
                <ellipse cx="0" cy="-28" rx="22" ry="8" fill="#5d3218" stroke={OUTLINE} strokeWidth="3" />
                <path d="M -14 -8 L 0 10 L 12 2" fill="none" stroke="#3e2723" strokeWidth="2.5" />
              </g>
              {/* Tipped over empty matla */}
              <g transform="translate(65, 16) rotate(72)">
                <ellipse cx="0" cy="0" rx="36" ry="30" fill="#b35c35" stroke={OUTLINE} strokeWidth="3.5" />
                <ellipse cx="0" cy="-25" rx="19" ry="7" fill="#3e2723" stroke={OUTLINE} strokeWidth="3" />
              </g>
            </g>
          );
        }

        if (prop === "wish_vision") {
          const floatY = Math.sin(t * 2.4) * 10;
          return (
            <g key={`${prop}-${idx}`} transform={`translate(540, ${475 + floatY})`}>
              {/* Thought bubble trail */}
              <circle cx="-115" cy="195" r="14" fill="#fff8e1" stroke="#d4ac0d" strokeWidth="3.5" opacity="0.92" />
              <circle cx="-75" cy="155" r="22" fill="#fff8e1" stroke="#d4ac0d" strokeWidth="3.5" opacity="0.94" />
              {/* Main Dream Cloud */}
              <g>
                <ellipse cx="0" cy="0" rx="265" ry="140" fill="rgba(255, 248, 225, 0.96)" stroke="#d4ac0d" strokeWidth="5" />
                <ellipse cx="-145" cy="-25" rx="100" ry="72" fill="#fff8e1" />
                <ellipse cx="145" cy="-25" rx="100" ry="72" fill="#fff8e1" />
                <ellipse cx="0" cy="-58" rx="125" ry="70" fill="#fff8e1" />
              </g>

              {/* Luxurious Golden Palace (center) */}
              <g transform="translate(0, 12)">
                <rect x="-86" y="-48" width="172" height="92" fill="#f7dc6f" stroke={OUTLINE} strokeWidth="3" />
                <polygon points="-102,-48 102,-48 0,-118" fill="#d4ac0d" stroke={OUTLINE} strokeWidth="3" />
                <path d="M -28 44 L -28 -8 Q 0 -32 28 -8 L 28 44 Z" fill="#922b21" stroke={OUTLINE} strokeWidth="2.8" />
                <rect x="-66" y="-20" width="22" height="28" rx="4" fill="#fef9e7" stroke={OUTLINE} strokeWidth="2.2" />
                <rect x="44" y="-20" width="22" height="28" rx="4" fill="#fef9e7" stroke={OUTLINE} strokeWidth="2.2" />
                {/* Side Domes */}
                <path d="M -86 -48 Q -64 -92 -42 -48 Z" fill="#f39c12" stroke={OUTLINE} strokeWidth="2.6" />
                <path d="M 42 -48 Q 64 -92 86 -48 Z" fill="#f39c12" stroke={OUTLINE} strokeWidth="2.6" />
              </g>

              {/* Stack of Gold Coins (left) */}
              <g transform="translate(-155, 22)">
                {[0, 14, 28, 42].map((dy, ci) => (
                  <ellipse key={ci} cx="0" cy={20 - dy} rx="34" ry="12" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2.5" />
                ))}
                <circle cx="38" cy="18" r="14" fill="#ffe082" stroke={OUTLINE} strokeWidth="2.4" />
                <circle cx="-36" cy="24" r="13" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2.4" />
              </g>

              {/* Money Bundles (right) */}
              <g transform="translate(155, 24)">
                <rect x="-42" y="-10" width="84" height="36" rx="6" fill="#2e7d32" stroke={OUTLINE} strokeWidth="2.8" />
                <rect x="-10" y="-10" width="20" height="36" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2" />
                <rect x="-32" y="-36" width="84" height="34" rx="6" fill="#388e3c" stroke={OUTLINE} strokeWidth="2.8" transform="rotate(-12)" />
                <rect x="0" y="-36" width="20" height="34" fill="#ffe082" stroke={OUTLINE} strokeWidth="2" transform="rotate(-12)" />
              </g>

              {/* Sparkles inside cloud */}
              <path
                d="M -110 -78 L -104 -64 L -90 -58 L -104 -52 L -110 -38 L -116 -52 L -130 -58 L -116 -64 Z"
                fill="#ffb300"
                opacity={shimmer}
              />
              <path
                d="M 118 -72 L 124 -60 L 136 -54 L 124 -48 L 118 -36 L 112 -48 L 100 -54 L 112 -60 Z"
                fill="#ffb300"
                opacity={shimmer}
              />
            </g>
          );
        }

        if (prop === "green_crops") {
          const sway = Math.sin(t * 2.8) * 9;
          return (
            <g key={`${prop}-${idx}`}>
              {[120, 210, 300, 390, 480, 570, 660, 750, 840, 930].map((cx, i) => (
                <g key={cx} transform={`translate(${cx}, ${1350 + (i % 2) * 28})`}>
                  <path
                    d={`M 0 0 Q ${sway} -55 ${sway * 1.4} -112`}
                    fill="none"
                    stroke={i % 2 === 0 ? "#2e7d32" : "#43a047"}
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M 0 -22 Q ${-22 + sway * 0.5} -52 ${-26 + sway * 0.7} -78`}
                    fill="none"
                    stroke="#66bb6a"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M 0 -34 Q ${24 + sway * 0.5} -60 ${26 + sway * 0.8} -86`}
                    fill="none"
                    stroke="#81c784"
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  <ellipse cx={sway * 1.4} cy="-114" rx="9" ry="18" fill="#cddc39" stroke="#33691e" strokeWidth="2" />
                </g>
              ))}
            </g>
          );
        }

        return null;
      })}
    </g>
  );
};
