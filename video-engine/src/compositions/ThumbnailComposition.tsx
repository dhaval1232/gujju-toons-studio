import "@fontsource/noto-sans-gujarati/700.css";
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { CharacterRig } from "../characters/CharacterRig";
import { CanvasParticles } from "../components/CanvasParticles";
import { ScenePropsLayer } from "../components/SceneProps";
import { EnvironmentStage } from "../environments/EnvironmentStage";
import type { CharacterProfile } from "../types/story";

const FARMER_PROFILE: CharacterProfile = {
  id: "farmer",
  name: "ખેડૂત",
  archetype: "villager",
  skinTone: "#c68652",
  hairColor: "#22150d",
  primaryColor: "#d97706",
  secondaryColor: "#9a3412",
  accentColor: "#f4ecd8",
  hasMustache: true,
  hasTurban: true,
  ageGroup: "adult",
  scale: 1.32,
};

export interface ThumbnailProps {
  titleText?: string;
}

export const ThumbnailComposition: React.FC<ThumbnailProps> = ({
  titleText = "જાદુઈ કૂવો!",
}) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#140a04", overflow: "hidden" }}>
      <EnvironmentStage
        environment="forest"
        environmentVariant="normal"
        timeOfDay="divine"
        width={1080}
        height={1920}
      />

      <svg
        width={1080}
        height={1920}
        viewBox="0 0 1080 1920"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: "absolute", inset: 0 }}
      >
        {/* Glowing Magical Well centered */}
        <g transform="translate(80, 40) scale(1.06)">
          <ScenePropsLayer propsList={["magic_well"]} hasCharacters={true} />
        </g>

        {/* Surprised Farmer on left */}
        <CharacterRig
          profile={FARMER_PROFILE}
          x={260}
          y={1490}
          scale={1.32}
          view="threeQuarter"
          action="standing"
          expression="surprise"
          seed={7}
        />
      </svg>

      {/* Golden magical sparkles */}
      <CanvasParticles width={1080} height={1920} weather="sparkles" seed={17} />

      {/* Top Bold Thumbnail Title */}
      <div
        style={{
          position: "absolute",
          top: 130,
          left: "50%",
          transform: "translateX(-50%)",
          width: "92%",
          textAlign: "center",
          fontFamily: "'Noto Sans Gujarati', sans-serif",
          fontWeight: 700,
          fontSize: 138,
          lineHeight: 1.15,
          color: "#fff8c4",
          WebkitTextStroke: "8px #4a1c06",
          paintOrder: "stroke fill",
          textShadow: "0 14px 32px rgba(0,0,0,0.75), 0 0 42px rgba(255,213,79,0.75)",
          letterSpacing: 1,
          zIndex: 20,
        }}
      >
        {titleText}
      </div>

      {/* Original Gujju Toons Corner Logo */}
      <img
        src={staticFile("logo.png")}
        alt="Gujju Toons"
        style={{
          position: "absolute",
          top: 42,
          right: 42,
          width: 148,
          height: 148,
          objectFit: "contain",
          filter: "drop-shadow(0 8px 18px rgba(0,0,0,0.55))",
          zIndex: 25,
        }}
      />
    </AbsoluteFill>
  );
};
