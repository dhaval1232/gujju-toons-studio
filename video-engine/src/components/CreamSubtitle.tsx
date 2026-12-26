import React from "react";
import { interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { CaptionBlock, SubtitleConfig } from "../types/story";

interface CreamSubtitleProps {
  blocks?: CaptionBlock[];
  config: SubtitleConfig;
  width: number;
}

/**
 * Reference-matched Gujarati subtitle banner:
 * Warm cream parchment paper banner, dark brown Noto Sans Gujarati Bold text,
 * max 2 lines, with active spoken word highlighted in crimson red.
 */
export const CreamSubtitle: React.FC<CreamSubtitleProps> = ({ blocks, config, width }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  if (!blocks || blocks.length === 0) return null;

  const activeBlock =
    blocks.find((b) => currentSec >= b.start - 0.05 && currentSec <= b.end + 0.18) ||
    (currentSec < blocks[0].start ? blocks[0] : blocks[blocks.length - 1]);

  if (!activeBlock) return null;

  const blockStartFrame = Math.max(0, Math.floor(activeBlock.start * fps));
  const enterProgress = spring({
    frame: Math.max(0, frame - blockStartFrame),
    fps,
    config: { damping: 18, stiffness: 180 },
  });

  const translateY = interpolate(enterProgress, [0, 1], [14, 0]);
  const opacity = interpolate(enterProgress, [0, 1], [0.25, 1]);

  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        bottom: config.bottomOffset,
        transform: `translate(-50%, ${translateY}px)`,
        opacity,
        maxWidth: Math.round(width * 0.88),
        zIndex: 40,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: `linear-gradient(180deg, ${config.backgroundColor} 0%, #efe0b9 100%)`,
          border: `3px solid ${config.borderColor}`,
          borderRadius: 14,
          padding: "16px 28px",
          boxShadow: "0 10px 26px rgba(24, 12, 4, 0.42), inset 0 1px 0 rgba(255,255,255,0.65)",
          textAlign: "center",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: config.fontSize,
          lineHeight: 1.38,
          wordBreak: "keep-all",
        }}
      >
        {activeBlock.words.map((w, i) => {
          const isActive = currentSec >= w.start - 0.04 && currentSec <= w.end + 0.08;
          const isSpoken = currentSec > w.end + 0.08;
          return (
            <span
              key={`${w.word}-${i}`}
              style={{
                color: isActive ? config.highlightColor : config.textColor,
                opacity: isActive ? 1 : isSpoken ? 0.96 : 0.9,
                transition: "color 0.08s ease",
                display: "inline-block",
                marginRight: i < activeBlock.words.length - 1 ? 10 : 0,
                transform: isActive ? "scale(1.04)" : "scale(1)",
              }}
            >
              {w.word}
            </span>
          );
        })}
      </div>
    </div>
  );
};

interface CornerLogoProps {
  logoPath: string;
  position: "top-right" | "top-left";
}

export const CornerLogo: React.FC<CornerLogoProps> = ({ logoPath, position }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <div
      style={{
        position: "absolute",
        top: 34,
        right: position === "top-right" ? 34 : undefined,
        left: position === "top-left" ? 34 : undefined,
        zIndex: 45,
        opacity: 0.92,
        transform: `scale(${interpolate(pop, [0, 1], [0.7, 1])})`,
        filter: "drop-shadow(0 6px 14px rgba(0,0,0,0.45))",
      }}
    >
      <img
        src={staticFile(logoPath)}
        alt="Gujju Toons"
        style={{
          width: 118,
          height: 118,
          objectFit: "contain",
        }}
      />
    </div>
  );
};
