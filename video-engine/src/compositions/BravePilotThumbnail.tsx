import "@fontsource/noto-sans-gujarati/700.css";
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { CanvasParticles } from "../components/CanvasParticles";
import { CommercialAirplane, IndianFlag, PilotCharacter } from "./BravePilotArt";

export interface BravePilotThumbProps {
  variant?: "youtube" | "instagram";
}

export const BravePilotThumbnail: React.FC<BravePilotThumbProps> = ({ variant = "youtube" }) => {
  const isIG = variant === "instagram";
  // Keep critical text & hero centered inside 1080x1080 safe box for IG profile grid!
  const titleTop = isIG ? 465 : 210;
  const subTop = isIG ? 600 : 340;
  const pillTop = isIG ? 705 : 445;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0e1b33", overflow: "hidden" }}>
      <svg width="1080" height="1920" viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="thumbBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0f2547" />
            <stop offset="50%" stopColor="#e67e22" />
            <stop offset="100%" stopColor="#1b5e20" />
          </linearGradient>
        </defs>
        <rect width="1080" height="1920" fill="url(#thumbBg)" />
        {/* Waving Indian Flag behind hero */}
        <IndianFlag x={220} y={isIG ? 780 : 590} width={640} height={380} />
        {/* Commercial Airplane soaring across */}
        <CommercialAirplane x={560} y={isIG ? 820 : 635} scale={1.14} rotate={-10} />
        {/* Captain Smit Machchhar foreground */}
        <PilotCharacter
          x={540}
          y={isIG ? 1580 : 1635}
          scale={isIG ? 1.3 : 1.44}
          expression="salute"
          salute
        />
      </svg>

      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={77} />

      {/* Main Bold Text */}
      <div
        style={{
          position: "absolute",
          top: titleTop,
          left: "50%",
          transform: "translateX(-50%)",
          width: "94%",
          textAlign: "center",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: isIG ? 92 : 96,
          lineHeight: 1.15,
          whiteSpace: "nowrap",
          color: "#fff8c4",
          WebkitTextStroke: "7px #3e1406",
          paintOrder: "stroke fill",
          textShadow: "0 12px 26px rgba(0,0,0,0.75)",
          zIndex: 20,
        }}
      >
        ગુજરાતનો અસલી હીરો!
      </div>

      {/* Secondary Text */}
      <div
        style={{
          position: "absolute",
          top: subTop,
          left: "50%",
          transform: "translateX(-50%)",
          width: "94%",
          textAlign: "center",
          whiteSpace: "nowrap",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: isIG ? 62 : 66,
          color: "#ffffff",
          WebkitTextStroke: "5px #0d2545",
          paintOrder: "stroke fill",
          textShadow: "0 8px 20px rgba(0,0,0,0.7)",
          zIndex: 20,
        }}
      >
        172 જીવ બચાવ્યા!
      </div>

      {/* Highlight Pill */}
      <div
        style={{
          position: "absolute",
          top: pillTop,
          left: "50%",
          transform: "translateX(-50%)",
          background: "#c62828",
          border: "4px solid #ffd54f",
          borderRadius: 999,
          padding: "12px 34px",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: isIG ? 42 : 48,
          color: "#fff8e1",
          boxShadow: "0 10px 26px rgba(0,0,0,0.55)",
          whiteSpace: "nowrap",
          zIndex: 20,
        }}
      >
        ₹25 લાખનું સન્માન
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
