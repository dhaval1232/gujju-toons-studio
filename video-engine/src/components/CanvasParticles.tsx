import React, { useEffect, useRef } from "react";
import { useCurrentFrame } from "remotion";
import type { WeatherType } from "../types/story";

interface CanvasParticlesProps {
  width: number;
  height: number;
  weather: WeatherType;
  seed?: number;
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Deterministic Canvas API particle renderer synchronized to Remotion's frame.
 * Renders golden dust motes, flower petals, raindrops, fireflies, or divine sparkles.
 */
export const CanvasParticles: React.FC<CanvasParticlesProps> = ({
  width,
  height,
  weather,
  seed = 1,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frame = useCurrentFrame();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);
    if (weather === "clear") return;

    const count =
      weather === "rain" ? 75 : weather === "petals" ? 28 : weather === "sparkles" ? 36 : 32;

    for (let i = 0; i < count; i++) {
      const r1 = pseudoRandom(seed * 100 + i * 3 + 1);
      const r2 = pseudoRandom(seed * 100 + i * 3 + 2);
      const r3 = pseudoRandom(seed * 100 + i * 3 + 3);

      if (weather === "rain") {
        const speedY = 26 + r3 * 16;
        const x = ((r1 * width - frame * 3.5) % width + width) % width;
        const y = ((r2 * height + frame * speedY) % height + height) % height;
        ctx.strokeStyle = `rgba(210, 232, 255, ${0.28 + r3 * 0.3})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + 26);
        ctx.stroke();
      } else if (weather === "petals") {
        const y = ((r2 * height + frame * (2.2 + r3 * 1.8)) % (height + 40)) - 20;
        const sway = Math.sin(frame * 0.06 + r1 * 10) * 28;
        const x = ((r1 * width + sway) % width + width) % width;
        const rot = frame * 0.05 + r1 * Math.PI * 2;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.fillStyle = i % 2 === 0 ? "rgba(255, 167, 38, 0.85)" : "rgba(239, 83, 80, 0.8)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (weather === "fireflies") {
        const x = r1 * width + Math.sin(frame * 0.03 + i) * 35;
        const y = r2 * height * 0.8 + Math.cos(frame * 0.025 + i * 2) * 22;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(frame * 0.08 + r3 * 6));
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 16);
        grad.addColorStop(0, `rgba(255, 241, 118, ${pulse})`);
        grad.addColorStop(1, "rgba(255, 241, 118, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Golden dust motes or divine sparkles
        const y = ((r2 * height - frame * (0.7 + r3 * 0.9)) % height + height) % height;
        const x = ((r1 * width + Math.sin(frame * 0.02 + i) * 18) % width + width) % width;
        const alpha = 0.25 + 0.55 * Math.abs(Math.sin(frame * 0.07 + r3 * 5));
        const radius = weather === "sparkles" ? 3.5 + r3 * 4.5 : 2 + r3 * 3;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 3);
        grad.addColorStop(0, `rgba(255, 236, 179, ${alpha})`);
        grad.addColorStop(1, "rgba(255, 236, 179, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [frame, width, height, weather, seed]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    />
  );
};
