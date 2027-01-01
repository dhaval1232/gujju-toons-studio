import React from "react";
import { interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrandingConfig, SubtitleConfig } from "../types/story";
import { CanvasParticles } from "./CanvasParticles";
import { CreamSubtitle } from "./CreamSubtitle";

interface GujjuToonsOutroProps {
  branding: BrandingConfig;
  subtitles: SubtitleConfig;
  width: number;
  height: number;
}

/**
 * Reusable Gujju Toons animated outro using the original transparent PNG logo
 * without redesigning or altering the artwork.
 */
export const GujjuToonsOutro: React.FC<GujjuToonsOutroProps> = ({
  branding,
  subtitles,
  width,
  height,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoPop = spring({ frame, fps, config: { damping: 12, stiffness: 110 } });
  const btnPop = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 14, stiffness: 130 } });
  const pulse = 1 + 0.03 * Math.sin(frame * 0.14);
  const glowRotate = frame * 0.6;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        overflow: "hidden",
        background: "radial-gradient(circle at 50% 38%, #5e2c14 0%, #2b1308 55%, #160903 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Noto Sans Gujarati', sans-serif",
      }}
    >
      {/* Warm rotating sunray halo behind logo */}
      <div
        style={{
          position: "absolute",
          width: 780,
          height: 780,
          top: "14%",
          borderRadius: "50%",
          background:
            "conic-gradient(from 0deg, rgba(255,213,79,0.16) 0deg 20deg, transparent 20deg 45deg, rgba(255,213,79,0.16) 45deg 65deg, transparent 65deg 90deg, rgba(255,213,79,0.16) 90deg 110deg, transparent 110deg 135deg, rgba(255,213,79,0.16) 135deg 155deg, transparent 155deg 180deg, rgba(255,213,79,0.16) 180deg 200deg, transparent 200deg 225deg, rgba(255,213,79,0.16) 225deg 245deg, transparent 245deg 270deg, rgba(255,213,79,0.16) 270deg 290deg, transparent 290deg 315deg, rgba(255,213,79,0.16) 315deg 335deg, transparent 335deg 360deg)",
          transform: `rotate(${glowRotate}deg)`,
          filter: "blur(6px)",
        }}
      />

      <CanvasParticles width={width} height={height} weather="sparkles" seed={99} />

      {/* Original Gujju Toons Logo */}
      <div
        style={{
          transform: `scale(${interpolate(logoPop, [0, 1], [0.4, 1]) * pulse})`,
          marginTop: -220,
          zIndex: 10,
          filter: "drop-shadow(0 20px 36px rgba(0,0,0,0.6))",
        }}
      >
        <img
          src={staticFile(branding.logoPath || "logo.png")}
          alt={branding.brandName}
          style={{
            width: Math.min(width, height) * 0.44,
            height: Math.min(width, height) * 0.44,
            objectFit: "contain",
          }}
        />
      </div>

      {/* Action Buttons: Like • Share • Follow • Subscribe */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          maxWidth: 780,
          gap: 20,
          marginTop: 28,
          zIndex: 10,
          opacity: interpolate(btnPop, [0, 1], [0, 1]),
          transform: `translateY(${interpolate(btnPop, [0, 1], [28, 0])}px)`,
        }}
      >
        {[
          { label: "❤️ Like", bg: "#c62828" },
          { label: "↗ Share", bg: "#ef6c00" },
          { label: "➕ Follow", bg: "#6a1b9a" },
          { label: "🔔 Subscribe", bg: "#2e7d32" },
        ].map((item, idx) => {
          const bounce = 1 + 0.05 * Math.sin(frame * 0.16 + idx * 1.4);
          return (
            <div
              key={item.label}
              style={{
                background: item.bg,
                color: "#fff8e7",
                padding: "14px 28px",
                borderRadius: 999,
                fontSize: 32,
                fontWeight: 700,
                border: "3px solid #ffd54f",
                boxShadow: "0 8px 20px rgba(0,0,0,0.45)",
                transform: `scale(${bounce})`,
              }}
            >
              {item.label}
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 24,
          color: "#ffd54f",
          fontSize: 34,
          fontWeight: 700,
          letterSpacing: 1,
          zIndex: 10,
          textShadow: "0 4px 12px rgba(0,0,0,0.65)",
        }}
      >
        {branding.handle || "@GujjuToons"}
      </div>

      {/* Synchronized Outro Narration Subtitles */}
      <CreamSubtitle
        blocks={branding.outroCaptionBlocks}
        config={{ ...subtitles, bottomOffset: Math.round(height * 0.1) }}
        width={width}
      />
    </div>
  );
};
