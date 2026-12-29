import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type {
  CharacterAction,
  CharacterExpression,
  CharacterProfile,
  CharacterView,
} from "../types/story";

interface CharacterRigProps {
  profile: CharacterProfile;
  x: number;
  y: number;
  scale?: number;
  view?: CharacterView;
  action?: CharacterAction;
  expression?: CharacterExpression;
  flipX?: boolean;
  mouthOpen?: number; // 0..1 from audio RMS lip-sync
  seed?: number;
}

const OUTLINE = "#2c1810";

export const CharacterRig: React.FC<CharacterRigProps> = ({
  profile,
  x,
  y,
  scale = 1,
  view = "threeQuarter",
  action = "standing",
  expression = "smiling",
  flipX = false,
  mouthOpen = 0,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Deterministic breathing & blinking
  const breath = Math.sin(t * 2.4 + seed) * 2.2;
  const blinkCycle = (t + seed * 0.73) % 3.4;
  const isBlinking = blinkCycle > 3.22;

  // Walk / run kinematics & Vetal hover
  const isVetal = profile.archetype === "vetal";
  const hoverY = isVetal ? Math.sin(t * 2.8 + seed) * 18 : 0;
  const isMoving = action === "walking" || action === "running";
  const walkSpeed = action === "running" ? 11.5 : 6.2;
  const walkSwing = isMoving ? Math.sin(t * walkSpeed + seed) : 0;
  const walkBob = isMoving ? Math.abs(Math.sin(t * walkSpeed + seed)) * 8 : 0;

  // Sitting / bowing offsets
  const sitOffset = action === "sitting" ? 42 : 0;
  const bodyTilt =
    action === "bowing"
      ? 14
      : action === "praying"
        ? 4
        : isMoving
          ? walkSwing * 2.5
          : Math.sin(t * 1.4 + seed) * 1.2;

  // Arm angles
  let leftArmAngle = isMoving ? -walkSwing * 26 : Math.sin(t * 1.8 + seed) * 4;
  let rightArmAngle = isMoving ? walkSwing * 26 : -Math.sin(t * 1.8 + seed) * 4;
  let leftForearmAngle = -14;
  let rightForearmAngle = 14;

  if (action === "praying") {
    leftArmAngle = 36;
    rightArmAngle = -36;
    leftForearmAngle = 78;
    rightForearmAngle = -78;
  } else if (action === "blessing") {
    rightArmAngle = -58;
    rightForearmAngle = -52 + Math.sin(t * 3) * 4;
    leftArmAngle = 16;
  } else if (action === "pointing") {
    rightArmAngle = -72;
    rightForearmAngle = -12;
  } else if (action === "speaking" || mouthOpen > 0.15) {
    rightArmAngle = -24 + Math.sin(t * 5.2) * 14;
    rightForearmAngle = -36 + Math.cos(t * 4.6) * 10;
    leftArmAngle = 16 + Math.sin(t * 3.8) * 6;
  }

  const headNod =
    mouthOpen > 0.12
      ? Math.sin(t * 7.5) * 3.2
      : action === "praying"
        ? 7
        : Math.sin(t * 1.3 + seed) * 1.8;

  const legLeftAngle = isMoving ? walkSwing * 24 : action === "sitting" ? -72 : 0;
  const legRightAngle = isMoving ? -walkSwing * 24 : action === "sitting" ? -68 : 0;

  const viewShiftX = view === "side" ? 10 : view === "threeQuarter" ? 5 : 0;
  const isBack = view === "back";

  const finalScale = scale * (profile.scale ?? 1);
  const dir = flipX ? -1 : 1;

  // Facial expression parameters
  const browTilt =
    expression === "sad" || expression === "crying" || expression === "fear"
      ? -10
      : expression === "anger"
        ? 14
        : expression === "surprise"
          ? -4
          : 0;
  const browLift =
    expression === "surprise" || expression === "fear"
      ? -5
      : expression === "sad"
        ? -2
        : 0;

  const eyeScaleY = isBlinking
    ? 0.08
    : expression === "devotion"
      ? 0.35
      : expression === "happy"
        ? 0.85
        : 1;

  const gradId = `skin_${profile.id}_${seed}`;
  const robeId = `robe_${profile.id}_${seed}`;

  return (
    <g transform={`translate(${x}, ${y}) scale(${dir * finalScale}, ${finalScale})`}>
      {/* Ground contact shadow */}
      <ellipse cx="0" cy="14" rx="68" ry="15" fill="rgba(22, 10, 4, 0.32)" />

      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={profile.skinTone} />
          <stop offset="100%" stopColor="#b57449" />
        </linearGradient>
        <linearGradient id={robeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={profile.primaryColor} />
          <stop offset="100%" stopColor={profile.secondaryColor} />
        </linearGradient>
      </defs>

      <g transform={`translate(0, ${-walkBob + sitOffset + hoverY})`}>
        {/* LEGS */}
        <g transform="translate(-20, -110)">
          <g transform={`rotate(${legLeftAngle})`}>
            <path
              d="M -14 0 Q -15 48 -11 94 L 11 94 Q 15 48 14 0 Z"
              fill={profile.hasSari ? profile.primaryColor : "#ebe4d8"}
              stroke={OUTLINE}
              strokeWidth="3.2"
            />
            <ellipse cx="2" cy="98" rx="19" ry="9" fill="#5d3a24" stroke={OUTLINE} strokeWidth="3" />
          </g>
        </g>

        <g transform="translate(20, -110)">
          <g transform={`rotate(${legRightAngle})`}>
            <path
              d="M -14 0 Q -15 48 -11 94 L 11 94 Q 15 48 14 0 Z"
              fill={profile.hasSari ? profile.primaryColor : "#ebe4d8"}
              stroke={OUTLINE}
              strokeWidth="3.2"
            />
            <ellipse cx="4" cy="98" rx="19" ry="9" fill="#5d3a24" stroke={OUTLINE} strokeWidth="3" />
          </g>
        </g>

        {/* UPPER BODY GROUP */}
        <g transform={`translate(0, ${-108 + breath * 0.6}) rotate(${bodyTilt})`}>
          {/* LEFT ARM (behind torso if 3/4) */}
          <g transform={`translate(-46, -126) rotate(${leftArmAngle})`}>
            <path
              d="M -12 0 Q -14 34 -10 66 L 10 66 Q 14 34 12 0 Z"
              fill={profile.primaryColor}
              stroke={OUTLINE}
              strokeWidth="3.2"
            />
            <g transform={`translate(0, 62) rotate(${leftForearmAngle})`}>
              <path
                d="M -9 0 Q -10 30 -7 56 L 7 56 Q 10 30 9 0 Z"
                fill={`url(#${gradId})`}
                stroke={OUTLINE}
                strokeWidth="3"
              />
              {/* Hand with thumb */}
              <g transform="translate(0, 58)">
                <ellipse cx="0" cy="0" rx="10" ry="12" fill={`url(#${gradId})`} stroke={OUTLINE} strokeWidth="2.8" />
                <ellipse cx="-8" cy="-2" rx="4" ry="7" fill={`url(#${gradId})`} stroke={OUTLINE} strokeWidth="2.4" transform="rotate(25 -8 -2)" />
              </g>
              {profile.accessory === "pot" && (
                <g transform="translate(10, 52)">
                  <ellipse cx="0" cy="0" rx="26" ry="22" fill="#c86d44" stroke={OUTLINE} strokeWidth="3.2" />
                  <ellipse cx="0" cy="-19" rx="13" ry="5" fill="#9c4c29" stroke={OUTLINE} strokeWidth="2.8" />
                  <circle cx="-8" cy="-2" r="2.5" fill="#fdebd0" />
                  <circle cx="0" cy="2" r="2.5" fill="#fdebd0" />
                  <circle cx="8" cy="-2" r="2.5" fill="#fdebd0" />
                </g>
              )}
            </g>
          </g>

          {/* TORSO / ROBE / SARI / DHOTI */}
          {profile.hasSari || profile.archetype === "sadhu" ? (
            <path
              d="M -46 -138 Q 0 -146 46 -138 L 62 18 Q 0 30 -62 18 Z"
              fill={`url(#${robeId})`}
              stroke={OUTLINE}
              strokeWidth="3.8"
            />
          ) : (
            <>
              <path
                d="M -46 -138 Q 0 -146 46 -138 L 52 -15 Q 0 -6 -52 -15 Z"
                fill={`url(#${robeId})`}
                stroke={OUTLINE}
                strokeWidth="3.8"
              />
              {/* Dhoti / Waistband */}
              <path
                d="M -52 -20 Q 0 -10 52 -20 L 56 14 Q 0 24 -56 14 Z"
                fill={profile.accentColor}
                stroke={OUTLINE}
                strokeWidth="3.4"
              />
            </>
          )}

          {/* Traditional Sari Pallu / Dupatta */}
          {profile.hasSari && (
            <path
              d="M -42 -136 Q 8 -80 48 -18 L 30 -6 Q -12 -66 -46 -116 Z"
              fill={profile.secondaryColor}
              stroke={OUTLINE}
              strokeWidth="2.8"
              opacity="0.92"
            />
          )}

          {/* Decorative hem dots (matching reference Gujarati attire) */}
          <g fill="#fdf2d0" opacity="0.88">
            {[-42, -26, -10, 6, 22, 38].map((dx) => (
              <circle key={dx} cx={dx} cy={profile.hasSari || profile.archetype === "sadhu" ? 10 : -24} r="3" />
            ))}
          </g>

          {/* Rudraksha / Flower Mala */}
          {profile.hasMala && (
            <g>
              <path
                d="M -22 -134 Q 0 -72 22 -134"
                fill="none"
                stroke="#6e2c00"
                strokeWidth="5"
                strokeDasharray="6 4"
              />
              <circle cx="0" cy="-101" r="7" fill="#e74c3c" stroke={OUTLINE} strokeWidth="2.2" />
            </g>
          )}

          {/* Kurta Collar & Buttons */}
          {!profile.hasSari && (
            <g>
              <path
                d="M -16 -140 Q 0 -122 16 -140"
                fill="none"
                stroke={OUTLINE}
                strokeWidth="3"
              />
              <line x1="0" y1="-128" x2="0" y2="-92" stroke={OUTLINE} strokeWidth="2.4" />
              <circle cx="0" cy="-116" r="2.5" fill={profile.accentColor} />
              <circle cx="0" cy="-102" r="2.5" fill={profile.accentColor} />
            </g>
          )}

          {/* NECK */}
          <rect
            x="-13"
            y="-164"
            width="26"
            height="30"
            rx="10"
            fill={`url(#${gradId})`}
            stroke={OUTLINE}
            strokeWidth="3.2"
          />

          {/* HEAD */}
          <g transform={`translate(0, -214) rotate(${headNod})`}>
            {/* Back Hair / Sari Veil */}
            {profile.hasSari && (
              <path
                d="M -52 -8 Q -64 60 -42 108 L 42 108 Q 64 60 52 -8 Q 0 -64 -52 -8 Z"
                fill={profile.secondaryColor}
                stroke={OUTLINE}
                strokeWidth="3.4"
              />
            )}

            {/* Ears */}
            <ellipse cx="-48" cy="4" rx="10" ry="15" fill={profile.skinTone} stroke={OUTLINE} strokeWidth="3.2" />
            <ellipse cx="48" cy="4" rx="10" ry="15" fill={profile.skinTone} stroke={OUTLINE} strokeWidth="3.2" />

            {/* Face Cranium (Sculpted Jawline) */}
            <path
              d="M -47 -4 C -49 -40 -26 -54 0 -54 C 26 -54 49 -40 47 -4 C 45 30 24 52 0 52 C -24 52 -45 30 -47 -4 Z"
              fill={`url(#${gradId})`}
              stroke={OUTLINE}
              strokeWidth="3.6"
            />
            {/* Warm Cheek Blush */}
            {!isBack && (
              <g opacity="0.28" fill="#e57373">
                <ellipse cx="-27" cy="14" rx="10" ry="6" />
                <ellipse cx="27" cy="14" rx="10" ry="6" />
              </g>
            )}

            {/* Hair */}
            {!profile.hasTurban && !profile.hasCrown && (
              <path
                d="M -48 -10 Q -46 -58 0 -58 Q 46 -58 48 -10 Q 24 -32 0 -24 Q -24 -32 -48 -10 Z"
                fill={profile.hairColor}
                stroke={OUTLINE}
                strokeWidth="3"
              />
            )}

            {/* Turban / Paghdi */}
            {profile.hasTurban && (
              <g>
                <path
                  d="M -52 -16 Q -56 -64 0 -66 Q 56 -64 52 -16 Q 0 -28 -52 -16 Z"
                  fill={profile.secondaryColor}
                  stroke={OUTLINE}
                  strokeWidth="3.5"
                />
                <path
                  d="M -44 -34 Q 0 -50 44 -34"
                  fill="none"
                  stroke={profile.accentColor}
                  strokeWidth="4"
                  opacity="0.85"
                />
              </g>
            )}

            {/* Royal / Divine Crown */}
            {profile.hasCrown && (
              <g transform="translate(0, -44)">
                <path
                  d="M -38 8 L -28 -28 L -10 -10 L 0 -38 L 10 -10 L 28 -28 L 38 8 Z"
                  fill="#f4d03f"
                  stroke={OUTLINE}
                  strokeWidth="3.2"
                />
                <circle cx="0" cy="-12" r="6" fill="#c0392b" stroke={OUTLINE} strokeWidth="2" />
                {profile.hasPeacockFeather && (
                  <g transform="translate(14, -36) rotate(18)">
                    <ellipse cx="0" cy="-14" rx="11" ry="18" fill="#1abc9c" stroke={OUTLINE} strokeWidth="2.2" />
                    <ellipse cx="0" cy="-14" rx="6" ry="10" fill="#2e86de" />
                    <circle cx="0" cy="-14" r="3" fill="#192a56" />
                  </g>
                )}
              </g>
            )}

            {/* FACIAL FEATURES (hidden on back view) */}
            {!isBack && (
              <g transform={`translate(${viewShiftX}, 0)`}>
                {/* Tilak or Bindi */}
                {profile.hasTilak && (
                  <path
                    d="M -4 -26 L 0 -10 L 4 -26 Z"
                    fill="#c0392b"
                    stroke="#f9e79f"
                    strokeWidth="1.5"
                  />
                )}
                {profile.hasBindi && (
                  <circle cx="0" cy="-16" r="4.5" fill="#c62828" stroke="#ffd54f" strokeWidth="1.2" />
                )}

                {/* Eyes */}
                {[-18, 18].map((ex, i) => (
                  <g key={ex} transform={`translate(${ex}, -2)`}>
                    <g transform={`scale(1, ${eyeScaleY})`}>
                      <ellipse cx="0" cy="0" rx="10" ry="11" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.5" />
                      <circle cx="1.5" cy="1" r="5.5" fill="#2c1810" />
                      <circle cx="3" cy="-1.5" r="2" fill="#ffffff" />
                    </g>
                    {/* Eyebrow */}
                    <path
                      d="M -11 -15 Q 0 -20 11 -15"
                      fill="none"
                      stroke={OUTLINE}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      transform={`translate(0, ${browLift}) rotate(${i === 0 ? browTilt : -browTilt})`}
                    />
                  </g>
                ))}

                {/* Nose */}
                <path
                  d="M 0 2 Q 5 11 -2 14"
                  fill="none"
                  stroke={OUTLINE}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />

                {/* Mustache */}
                {profile.hasMustache && (
                  <path
                    d="M -22 22 Q -10 14 0 20 Q 10 14 22 22 Q 10 26 0 22 Q -10 26 -22 22 Z"
                    fill={profile.hairColor}
                    stroke={OUTLINE}
                    strokeWidth="1.8"
                  />
                )}

                {/* Flowing Elder Beard (for Sadhu / Rishi) */}
                {profile.hasBeard && (
                  <path
                    d="M -34 22 Q -38 66 0 88 Q 38 66 34 22 Q 18 32 0 32 Q -18 32 -34 22 Z"
                    fill={profile.hairColor}
                    stroke={OUTLINE}
                    strokeWidth="3"
                  />
                )}

                {/* Mouth (Lip-Synced + Expression) */}
                {mouthOpen > 0.14 ? (
                  <ellipse
                    cx="0"
                    cy="28"
                    rx={9 + mouthOpen * 4}
                    ry={3 + mouthOpen * 10}
                    fill="#6e1a1a"
                    stroke={OUTLINE}
                    strokeWidth="2.4"
                  />
                ) : expression === "sad" || expression === "crying" || expression === "fear" ? (
                  <path
                    d="M -12 31 Q 0 23 12 31"
                    fill="none"
                    stroke={OUTLINE}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                ) : expression === "surprise" ? (
                  <ellipse cx="0" cy="29" rx="7" ry="8" fill="#6e1a1a" stroke={OUTLINE} strokeWidth="2.5" />
                ) : (
                  <path
                    d="M -14 25 Q 0 36 14 25"
                    fill="none"
                    stroke={OUTLINE}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                )}

                {/* Crying tears */}
                {expression === "crying" && (
                  <g fill="#5dade2" opacity="0.85">
                    <ellipse cx="-18" cy="12" rx="3" ry="6" />
                    <ellipse cx="18" cy="12" rx="3" ry="6" />
                  </g>
                )}
              </g>
            )}
          </g>

          {/* RIGHT ARM (in front) */}
          <g transform={`translate(46, -126) rotate(${rightArmAngle})`}>
            <path
              d="M -12 0 Q -14 34 -10 66 L 10 66 Q 14 34 12 0 Z"
              fill={profile.primaryColor}
              stroke={OUTLINE}
              strokeWidth="3.2"
            />
            <g transform={`translate(0, 62) rotate(${rightForearmAngle})`}>
              <path
                d="M -9 0 Q -10 30 -7 56 L 7 56 Q 10 30 9 0 Z"
                fill={`url(#${gradId})`}
                stroke={OUTLINE}
                strokeWidth="3"
              />
              {/* Hand with thumb */}
              <g transform="translate(0, 58)">
                <ellipse cx="0" cy="0" rx="10" ry="12" fill={`url(#${gradId})`} stroke={OUTLINE} strokeWidth="2.8" />
                <ellipse cx="8" cy="-2" rx="4" ry="7" fill={`url(#${gradId})`} stroke={OUTLINE} strokeWidth="2.4" transform="rotate(-25 8 -2)" />
              </g>

              {/* Held Props (offset outward so they never overlap head) */}
              {profile.accessory === "staff" && (
                <g transform={`translate(18, 52) rotate(${-(rightArmAngle + rightForearmAngle) + 6})`}>
                  <line x1="0" y1="-165" x2="0" y2="120" stroke="#6e3b1b" strokeWidth="9" strokeLinecap="round" />
                  <circle cx="0" cy="-168" r="7" fill="#d4ac0d" stroke={OUTLINE} strokeWidth="2.5" />
                </g>
              )}
              {profile.accessory === "sword" && (
                <g transform={`translate(4, 54) rotate(${-(rightArmAngle + rightForearmAngle) - 25})`}>
                  <rect x="-4" y="-95" width="8" height="92" rx="3" fill="#dfe6e9" stroke={OUTLINE} strokeWidth="2.5" />
                  <rect x="-14" y="-5" width="28" height="7" rx="3" fill="#f1c40f" stroke={OUTLINE} strokeWidth="2" />
                </g>
              )}
              {profile.accessory === "gada" && (
                <g transform="translate(0, 56) rotate(-25)">
                  <rect x="-4" y="-75" width="8" height="75" fill="#d4ac0d" stroke={OUTLINE} strokeWidth="2.5" />
                  <circle cx="0" cy="-86" r="24" fill="#f1c40f" stroke={OUTLINE} strokeWidth="3.2" />
                </g>
              )}
            </g>
          </g>
        </g>
      </g>
    </g>
  );
};
