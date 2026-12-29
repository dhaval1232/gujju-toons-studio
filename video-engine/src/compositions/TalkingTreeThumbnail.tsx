import "@fontsource/noto-sans-gujarati/700.css";
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { CanvasParticles } from "../components/CanvasParticles";
import { GiantBanyanTree, NightSkyBackdrop, RohanCharacter } from "./TalkingTreeArt";

export interface TalkingTreeThumbProps {
  variant?: "youtube" | "instagram";
}

export const TalkingTreeThumbnail: React.FC<TalkingTreeThumbProps> = ({ variant = "youtube" }) => {
  const isIG = variant === "instagram";
  // STRICT: NO parrot revealed on thumbnail or cover!
  return (
    <AbsoluteFill style={{ backgroundColor: "#070d24", overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <NightSkyBackdrop moonX={820} moonY={isIG ? 540 : 300} />
        <GiantBanyanTree x={640} y={1320} scale={1.15} night pulseVoice revealParrot={false} />
        <RohanCharacter
          x={280}
          y={1525}
          scale={1.34}
          expression="surprise"
          holdingLantern
        />
      </svg>

      <CanvasParticles width={1080} height={1920} weather="fireflies" seed={13} />

      {/* Bold Hook Text — kept well clear of logo & centered for IG grid */}
      <div
        style={{
          position: "absolute",
          top: isIG ? 460 : 215,
          left: "50%",
          transform: "translateX(-50%)",
          width: "92%",
          textAlign: "center",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: isIG ? 94 : 102,
          lineHeight: 1.18,
          color: "#fff8c4",
          WebkitTextStroke: "7px #101936",
          paintOrder: "stroke fill",
          textShadow: "0 14px 32px rgba(0,0,0,0.8), 0 0 36px rgba(128,222,234,0.5)",
          zIndex: 20,
        }}
      >
        આ ઝાડ રાત્રે
        <br />
        બોલતું હતું!
      </div>

      {/* Original Gujju Toons Logo */}
      <img
        src={staticFile("logo.png")}
        alt="Gujju Toons"
        style={{
          position: "absolute",
          top: 40,
          right: 40,
          width: 140,
          height: 140,
          objectFit: "contain",
          filter: "drop-shadow(0 8px 18px rgba(0,0,0,0.55))",
          zIndex: 25,
        }}
      />
    </AbsoluteFill>
  );
};
