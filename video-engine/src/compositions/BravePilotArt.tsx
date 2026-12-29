import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";

const OUTLINE = "#1b1420";

export const DisclaimerBadge: React.FC = () => (
  <div
    style={{
      position: "absolute",
      top: 40,
      left: 34,
      zIndex: 45,
      background: "rgba(18, 22, 34, 0.72)",
      border: "2px solid rgba(255, 213, 79, 0.72)",
      borderRadius: 999,
      padding: "10px 20px",
      color: "#fff8e1",
      fontFamily: "'Noto Sans Gujarati', sans-serif",
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: 0.3,
      backdropFilter: "blur(6px)",
      boxShadow: "0 6px 16px rgba(0,0,0,0.35)",
    }}
  >
    સાચી ઘટના પર આધારિત એનિમેશન
  </div>
);

export const ScreenTitleBadge: React.FC<{
  text: string;
  subText?: string;
  accent?: string;
  top?: number;
}> = ({ text, subText, accent = "#ffd54f", top = 195 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = Math.min(1, frame / (fps * 0.45));
  const scale = 0.88 + 0.12 * (1 - Math.pow(1 - t, 3));
  const opacity = t;
  return (
    <div
      style={{
        position: "absolute",
        top,
        left: "50%",
        transform: `translateX(-50%) scale(${scale})`,
        opacity,
        zIndex: 35,
        textAlign: "center",
        width: "90%",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          display: "inline-block",
          background: "linear-gradient(135deg, rgba(16, 26, 52, 0.88), rgba(29, 45, 80, 0.84))",
          border: `3.5px solid ${accent}`,
          borderRadius: 22,
          padding: "14px 34px",
          boxShadow: "0 14px 30px rgba(0,0,0,0.48)",
        }}
      >
        <div
          style={{
            fontFamily: "'Noto Sans Gujarati', sans-serif",
            fontWeight: 700,
            fontSize: 48,
            lineHeight: 1.25,
            color: accent,
            textShadow: "0 3px 10px rgba(0,0,0,0.65)",
          }}
        >
          {text}
        </div>
        {subText && (
          <div
            style={{
              marginTop: 6,
              fontFamily: "'Noto Sans Gujarati', sans-serif",
              fontWeight: 700,
              fontSize: 34,
              color: "#fff8e7",
            }}
          >
            {subText}
          </div>
        )}
      </div>
    </div>
  );
};

export const CommercialAirplane: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  alertGlow?: boolean;
}> = ({ x, y, scale = 1, rotate = 0, alertGlow = false }) => {
  const frame = useCurrentFrame();
  const navOn = Math.floor(frame / 10) % 2 === 0;
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      {/* Contrail */}
      <path
        d="M -255 18 Q -420 22 -580 34"
        stroke="rgba(255,255,255,0.48)"
        strokeWidth="12"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M -255 24 Q -390 30 -510 42"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Far Wing */}
      <polygon points="35,-12 -45,-88 -95,-84 -35,-12" fill="#cfd8dc" stroke={OUTLINE} strokeWidth="3.5" />
      {/* Tail Fin */}
      <path
        d="M -185 -18 L -245 -112 L -208 -116 L -128 -18 Z"
        fill="#0d47a1"
        stroke={OUTLINE}
        strokeWidth="4"
      />
      {/* Tricolor accent stripe on tail */}
      <path d="M -215 -78 L -175 -78 L -162 -60 L -204 -60 Z" fill="#ff9933" />
      <path d="M -204 -60 L -162 -60 L -150 -44 L -193 -44 Z" fill="#ffffff" />
      <path d="M -193 -44 L -150 -44 L -138 -28 L -182 -28 Z" fill="#138808" />
      {/* Main Fuselage */}
      <path
        d="M -230 14 Q -215 -24 -120 -26 L 145 -26 Q 238 -24 268 12 Q 248 34 155 34 L -125 34 Q -210 34 -230 14 Z"
        fill="#f5f8fb"
        stroke={OUTLINE}
        strokeWidth="4.5"
      />
      {/* Blue Belly Stripe */}
      <path
        d="M -212 16 Q -120 20 155 20 Q 222 20 258 12 Q 238 30 155 32 L -125 32 Q -198 32 -212 16 Z"
        fill="#1565c0"
      />
      {/* Orange Accent Ribbon */}
      <path d="M -165 6 L 195 6 L 195 13 L -165 13 Z" fill="#fb8c00" />
      {/* Cockpit Windshield */}
      <path
        d="M 188 -20 Q 226 -18 244 -2 L 194 -2 Z"
        fill={alertGlow && navOn ? "#ff8a65" : "#263238"}
        stroke={OUTLINE}
        strokeWidth="3"
      />
      {/* Cabin Windows */}
      {[-110, -78, -46, -14, 18, 50, 82, 114, 146].map((wx) => (
        <rect
          key={wx}
          x={wx}
          y="-14"
          width="18"
          height="13"
          rx="4"
          fill={alertGlow ? "#ffe082" : "#64b5f6"}
          stroke="#1e2a38"
          strokeWidth="2"
        />
      ))}
      {/* Main Near Wing */}
      <polygon
        points="42,14 -88,92 -136,88 -28,14"
        fill="#e3ecf2"
        stroke={OUTLINE}
        strokeWidth="4"
      />
      {/* Jet Engine under wing */}
      <rect x="-12" y="24" width="66" height="28" rx="12" fill="#90a4ae" stroke={OUTLINE} strokeWidth="3.5" />
      <ellipse cx="52" cy="38" rx="8" ry="12" fill="#37474f" stroke={OUTLINE} strokeWidth="2.5" />
      {/* Blinking Beacon / Nav Light */}
      {navOn && (
        <circle cx="-132" cy="88" r="10" fill={alertGlow ? "#ff3d00" : "#ffea00"} opacity="0.9" />
      )}
    </g>
  );
};

export const IndianFlag: React.FC<{
  x: number;
  y: number;
  width?: number;
  height?: number;
}> = ({ x, y, width = 560, height = 340 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const w1 = Math.sin(t * 4.2) * 14;
  const w2 = Math.cos(t * 4.2) * 12;
  const stripeH = height / 3;
  const cx = x + width * 0.5;
  const cy = y + height * 0.5 + w1 * 0.35;
  const r = stripeH * 0.42;

  return (
    <g>
      {/* Flagpole */}
      <rect x={x - 16} y={y - 30} width="16" height={height + 520} rx="6" fill="#d4ac0d" stroke={OUTLINE} strokeWidth="3.5" />
      <circle cx={x - 8} cy={y - 36} r="14" fill="#ffd54f" stroke={OUTLINE} strokeWidth="3" />
      {/* Saffron */}
      <path
        d={`M ${x} ${y} Q ${x + width * 0.35} ${y + w1} ${x + width * 0.65} ${y - w2} T ${x + width} ${y + w1 * 0.5} L ${x + width} ${y + stripeH + w1 * 0.5} Q ${x + width * 0.65} ${y + stripeH - w2} ${x + width * 0.35} ${y + stripeH + w1} T ${x} ${y + stripeH} Z`}
        fill="#ff9933"
        stroke={OUTLINE}
        strokeWidth="3"
      />
      {/* White */}
      <path
        d={`M ${x} ${y + stripeH} Q ${x + width * 0.35} ${y + stripeH + w1} ${x + width * 0.65} ${y + stripeH - w2} T ${x + width} ${y + stripeH + w1 * 0.5} L ${x + width} ${y + stripeH * 2 + w1 * 0.5} Q ${x + width * 0.65} ${y + stripeH * 2 - w2} ${x + width * 0.35} ${y + stripeH * 2 + w1} T ${x} ${y + stripeH * 2} Z`}
        fill="#ffffff"
        stroke={OUTLINE}
        strokeWidth="3"
      />
      {/* Green */}
      <path
        d={`M ${x} ${y + stripeH * 2} Q ${x + width * 0.35} ${y + stripeH * 2 + w1} ${x + width * 0.65} ${y + stripeH * 2 - w2} T ${x + width} ${y + stripeH * 2 + w1 * 0.5} L ${x + width} ${y + height + w1 * 0.5} Q ${x + width * 0.65} ${y + height - w2} ${x + width * 0.35} ${y + height + w1} T ${x} ${y + height} Z`}
        fill="#138808"
        stroke={OUTLINE}
        strokeWidth="3"
      />
      {/* Ashoka Chakra */}
      <g transform={`translate(${cx}, ${cy})`}>
        <circle cx="0" cy="0" r={r} fill="none" stroke="#000080" strokeWidth="5" />
        <circle cx="0" cy="0" r="6" fill="#000080" />
        {Array.from({ length: 12 }).map((_, i) => {
          const ang = (i * 30 * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={Math.cos(ang) * -r}
              y1={Math.sin(ang) * -r}
              x2={Math.cos(ang) * r}
              y2={Math.sin(ang) * r}
              stroke="#000080"
              strokeWidth="2.5"
            />
          );
        })}
      </g>
    </g>
  );
};

export const PilotCharacter: React.FC<{
  x: number;
  y: number;
  scale?: number;
  expression?: "determined" | "smiling" | "concerned" | "salute";
  mouthOpen?: number;
  showBandage?: boolean;
  salute?: boolean;
}> = ({
  x,
  y,
  scale = 1,
  expression = "determined",
  mouthOpen = 0,
  showBandage = false,
  salute = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const breath = Math.sin(t * 2.5) * 3;
  const blink = (t + 0.9) % 3.5 > 3.33;
  const eyeScaleY = blink ? 0.1 : 1;

  const browTilt =
    expression === "determined" ? 10 : expression === "concerned" ? -8 : 0;

  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      {/* Ground shadow */}
      <ellipse cx="0" cy="22" rx="88" ry="18" fill="rgba(10,12,24,0.34)" />

      <g transform={`translate(0, ${breath * 0.5})`}>
        {/* Navy Trousers */}
        <rect x="-46" y="-128" width="38" height="132" rx="12" fill="#132238" stroke={OUTLINE} strokeWidth="4" />
        <rect x="8" y="-128" width="38" height="132" rx="12" fill="#132238" stroke={OUTLINE} strokeWidth="4" />
        {/* Polished Black Shoes */}
        <ellipse cx="-28" cy="10" rx="28" ry="13" fill="#1a1a1a" stroke={OUTLINE} strokeWidth="3.5" />
        <ellipse cx="28" cy="10" rx="28" ry="13" fill="#1a1a1a" stroke={OUTLINE} strokeWidth="3.5" />

        {/* Torso: Crisp Navy Pilot Blazer */}
        <path
          d="M -78 -305 Q 0 -320 78 -305 L 88 -118 Q 0 -106 -88 -118 Z"
          fill="#1b2e4b"
          stroke={OUTLINE}
          strokeWidth="4.5"
        />
        {/* White Shirt V & Navy Tie */}
        <polygon points="-28,-308 28,-308 0,-210" fill="#ffffff" stroke={OUTLINE} strokeWidth="3" />
        <polygon points="-9,-295 9,-295 14,-235 0,-218 -14,-235" fill="#0d1b2a" stroke={OUTLINE} strokeWidth="2.5" />
        {/* Golden Wing Badge on Chest */}
        <g transform="translate(36, -242)">
          <path d="M -22 -2 L 0 -8 L 22 -2 L 16 6 L -16 6 Z" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2" />
          <circle cx="0" cy="0" r="5" fill="#ffb300" />
        </g>
        {/* Gold Shoulder Epaulettes (4 Captain Bars!) */}
        {[-68, 34].map((ex) => (
          <g key={ex} transform={`translate(${ex}, -306)`}>
            <rect x="0" y="-8" width="34" height="18" rx="4" fill="#101c2e" stroke={OUTLINE} strokeWidth="2.5" />
            {[4, 12, 20, 28].map((bx) => (
              <rect key={bx} x={bx - 1.5} y="-6" width="3" height="14" fill="#ffd54f" />
            ))}
          </g>
        ))}

        {/* Left Arm */}
        <g transform="translate(-82, -290) rotate(12)">
          <rect x="-18" y="0" width="36" height="132" rx="16" fill="#1b2e4b" stroke={OUTLINE} strokeWidth="4" />
          {/* Gold Cuff Stripes */}
          <line x1="-17" y1="108" x2="17" y2="108" stroke="#ffd54f" strokeWidth="4" />
          <line x1="-17" y1="118" x2="17" y2="118" stroke="#ffd54f" strokeWidth="4" />
          <circle cx="0" cy="144" r="17" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.5" />
        </g>

        {/* Right Arm (optional Salute pose!) */}
        {salute ? (
          <g transform="translate(82, -285)">
            <path d="M 0 0 L 42 -62 L -20 -116" fill="none" stroke="#1b2e4b" strokeWidth="34" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M 0 0 L 42 -62 L -20 -116" fill="none" stroke={OUTLINE} strokeWidth="40" strokeLinecap="round" strokeLinejoin="round" opacity="0.22" />
            <ellipse cx="-24" cy="-120" rx="22" ry="12" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.5" transform="rotate(-18 -24 -120)" />
          </g>
        ) : (
          <g transform="translate(82, -290) rotate(-12)">
            <rect x="-18" y="0" width="36" height="132" rx="16" fill="#1b2e4b" stroke={OUTLINE} strokeWidth="4" />
            <line x1="-17" y1="108" x2="17" y2="108" stroke="#ffd54f" strokeWidth="4" />
            <line x1="-17" y1="118" x2="17" y2="118" stroke="#ffd54f" strokeWidth="4" />
            <circle cx="0" cy="144" r="17" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.5" />
          </g>
        )}

        {/* Neck */}
        <rect x="-20" y="-338" width="40" height="38" rx="12" fill="#d89b6e" stroke={OUTLINE} strokeWidth="4" />

        {/* Head */}
        <g transform="translate(0, -398)">
          {/* Ears */}
          <ellipse cx="-62" cy="6" rx="13" ry="19" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.8" />
          <ellipse cx="62" cy="6" rx="13" ry="19" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.8" />
          {/* Face */}
          <path
            d="M -60 -8 C -62 -56 -34 -72 0 -72 C 34 -72 62 -56 60 -8 C 58 38 30 66 0 66 C -30 66 -58 38 -60 -8 Z"
            fill="#dfaa80"
            stroke={OUTLINE}
            strokeWidth="4.2"
          />
          {/* Short Neat Dark Hair under cap */}
          <path d="M -60 -20 Q -62 -68 0 -70 Q 62 -68 60 -20 Z" fill="#1e1612" />
          {/* Captain Peak Cap */}
          <g transform="translate(0, -58)">
            <path
              d="M -78 -4 Q 0 -58 78 -4 L 68 18 L -68 18 Z"
              fill="#1b2e4b"
              stroke={OUTLINE}
              strokeWidth="4"
            />
            {/* Cap Band & Visor */}
            <rect x="-68" y="4" width="136" height="16" rx="4" fill="#0d1b2a" stroke={OUTLINE} strokeWidth="3" />
            <path d="M -66 18 Q 0 38 66 18 Z" fill="#0a121c" stroke={OUTLINE} strokeWidth="3.5" />
            {/* Gold Emblem */}
            <circle cx="0" cy="-12" r="14" fill="#ffd54f" stroke={OUTLINE} strokeWidth="2.5" />
            <path d="M -22 -12 L -10 -16 L -10 -8 Z M 22 -12 L 10 -16 L 10 -8 Z" fill="#ffd54f" stroke={OUTLINE} strokeWidth="1.8" />
          </g>

          {/* Subtle Non-Graphic Bandage on Forehead/Cheek when injured */}
          {showBandage && (
            <g transform="translate(30, -24) rotate(-14)">
              <rect x="-18" y="-8" width="36" height="16" rx="5" fill="#fff8e7" stroke="#8d6e63" strokeWidth="2.5" />
              <rect x="-6" y="-6" width="12" height="12" fill="#f5e1c8" />
            </g>
          )}

          {/* Eyes */}
          {[-23, 23].map((ex, i) => (
            <g key={ex} transform={`translate(${ex}, -2)`}>
              <g transform={`scale(1, ${eyeScaleY})`}>
                <ellipse cx="0" cy="0" rx="13" ry="14" fill="#ffffff" stroke={OUTLINE} strokeWidth="3" />
                <circle cx="1.5" cy="1" r="7" fill="#1b1410" />
                <circle cx="3.5" cy="-2" r="2.6" fill="#ffffff" />
              </g>
              <path
                d="M -15 -20 Q 0 -26 15 -20"
                fill="none"
                stroke="#1b1410"
                strokeWidth="4.5"
                strokeLinecap="round"
                transform={`rotate(${i === 0 ? browTilt : -browTilt})`}
              />
            </g>
          ))}

          {/* Nose */}
          <path d="M 0 2 Q 7 15 -3 20" fill="none" stroke={OUTLINE} strokeWidth="3.2" strokeLinecap="round" />

          {/* Mouth (Lip-Sync / Smile / Determined) */}
          {mouthOpen > 0.14 ? (
            <ellipse cx="0" cy="37" rx={12 + mouthOpen * 5} ry={4 + mouthOpen * 11} fill="#6e1a1a" stroke={OUTLINE} strokeWidth="2.8" />
          ) : expression === "smiling" || expression === "salute" ? (
            <path d="M -20 32 Q 0 48 20 32" fill="none" stroke={OUTLINE} strokeWidth="4" strokeLinecap="round" />
          ) : expression === "concerned" ? (
            <path d="M -16 40 Q 0 30 16 40" fill="none" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
          ) : (
            <path d="M -16 36 Q 0 41 16 36" fill="none" stroke={OUTLINE} strokeWidth="3.8" strokeLinecap="round" />
          )}
        </g>
      </g>
    </g>
  );
};

export const LeaderCharacter: React.FC<{
  x: number;
  y: number;
  scale?: number;
  variant: "cm" | "dycm";
}> = ({ x, y, scale = 1, variant }) => {
  const isCM = variant === "cm";
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const breath = Math.sin(frame / fps * 2.2 + (isCM ? 0 : 1.4)) * 2.5;

  return (
    <g transform={`translate(${x}, ${y + breath}) scale(${scale})`}>
      <ellipse cx="0" cy="20" rx="76" ry="16" fill="rgba(10,12,24,0.3)" />
      {/* Trousers */}
      <rect x="-38" y="-118" width="32" height="122" rx="10" fill="#f5efe4" stroke={OUTLINE} strokeWidth="3.5" />
      <rect x="6" y="-118" width="32" height="122" rx="10" fill="#f5efe4" stroke={OUTLINE} strokeWidth="3.5" />
      {/* Kurta */}
      <path
        d="M -68 -285 Q 0 -298 68 -285 L 78 -108 Q 0 -96 -78 -108 Z"
        fill="#fffaf0"
        stroke={OUTLINE}
        strokeWidth="4"
      />
      {/* Jacket for DyCM */}
      {!isCM && (
        <path
          d="M -68 -285 L -24 -285 L -18 -112 L -74 -112 Z M 68 -285 L 24 -285 L 18 -112 L 74 -112 Z"
          fill="#d97706"
          stroke={OUTLINE}
          strokeWidth="3.5"
        />
      )}
      {/* Arms */}
      <rect x="-86" y="-270" width="30" height="118" rx="14" fill={isCM ? "#fffaf0" : "#d97706"} stroke={OUTLINE} strokeWidth="3.5" />
      <rect x="56" y="-270" width="30" height="118" rx="14" fill={isCM ? "#fffaf0" : "#d97706"} stroke={OUTLINE} strokeWidth="3.5" />
      <circle cx="-71" cy="-140" r="14" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3" />
      <circle cx="71" cy="-140" r="14" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3" />
      {/* Neck & Head */}
      <rect x="-18" y="-316" width="36" height="36" rx="10" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.5" />
      <g transform="translate(0, -372)">
        <ellipse cx="-54" cy="4" rx="11" ry="16" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.5" />
        <ellipse cx="54" cy="4" rx="11" ry="16" fill="#d89b6e" stroke={OUTLINE} strokeWidth="3.5" />
        <path
          d="M -52 -6 C -54 -48 -28 -62 0 -62 C 28 -62 54 -48 52 -6 C 50 32 26 56 0 56 C -26 56 -50 32 -52 -6 Z"
          fill="#dfaa80"
          stroke={OUTLINE}
          strokeWidth="3.8"
        />
        {/* Hair */}
        <path
          d="M -52 -14 Q -52 -64 0 -66 Q 52 -64 52 -14 Q 20 -36 -52 -14 Z"
          fill={isCM ? "#d5d8dc" : "#1f1814"}
          stroke={OUTLINE}
          strokeWidth="3"
        />
        {/* Eyes */}
        {[-20, 20].map((ex) => (
          <g key={ex} transform={`translate(${ex}, -2)`}>
            <ellipse cx="0" cy="0" rx="10" ry="11" fill="#ffffff" stroke={OUTLINE} strokeWidth="2.5" />
            <circle cx="1" cy="1" r="5.5" fill="#1b1410" />
            <circle cx="2.5" cy="-1.5" r="2" fill="#ffffff" />
          </g>
        ))}
        {/* Glasses for CM Bhupendra Patel */}
        {isCM && (
          <g fill="none" stroke="#34495e" strokeWidth="3.2">
            <rect x="-34" y="-14" width="28" height="22" rx="6" />
            <rect x="6" y="-14" width="28" height="22" rx="6" />
            <line x1="-6" y1="-4" x2="6" y2="-4" />
          </g>
        )}
        {/* Nose & Warm Smile */}
        <path d="M 0 2 Q 5 12 -2 16" fill="none" stroke={OUTLINE} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M -16 28 Q 0 42 16 28" fill="none" stroke={OUTLINE} strokeWidth="3.5" strokeLinecap="round" />
      </g>
    </g>
  );
};
