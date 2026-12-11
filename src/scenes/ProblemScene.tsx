import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {COLORS, FONT_MONO} from "../lib/tokens";
import {useGsapTimeline} from "../lib/gsap";
import {Stage, STAGE} from "./Stage";

const dots = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** Problema: càlcul píxel a píxel → comptador absurd, bateria buida, alerta tèrmica. */
export const ProblemScene: React.FC = () => {
  const frame = useCurrentFrame();
  // Comptador i bateria amb GSAP (timeline en pausa + seek per fotograma)
  const v = useGsapTimeline({n: 0, battery: 100}, (tl, t) => {
    tl.to(t, {n: 150_000_000, duration: 7, ease: "power2.in"}, 0);
    tl.to(t, {battery: 0, duration: 7, ease: "none"}, 0);
  });

  const danger = v.battery < 45;
  const flash = danger ? 0.45 + 0.55 * Math.abs(Math.sin(frame * 0.18)) : 0;
  const jitter = danger ? Math.sin(frame * 2.3) * 6 : 0;
  const barColor = v.battery > 45 ? COLORS.cyan : v.battery > 20 ? COLORS.amber : COLORS.alert;

  return (
    <>
    <Stage label="PERÒ…">
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 56,
          transform: `translateX(${jitter}px)`,
        }}
      >
        <div style={{fontFamily: FONT_MONO, color: COLORS.muted, fontSize: 40}}>2.500.000 px × 60 fps =</div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontVariantNumeric: "tabular-nums",
            fontWeight: 800,
            fontSize: 112,
            color: danger ? COLORS.alert : COLORS.cyan,
            textShadow: `0 0 30px ${danger ? COLORS.alert : COLORS.cyan}`,
          }}
        >
          {dots(v.n)}
        </div>
        <div style={{fontFamily: FONT_MONO, color: COLORS.muted, fontSize: 40}}>càlculs / segon</div>

        <div
          style={{
            width: STAGE.width * 0.7,
            height: 90,
            border: `5px solid ${barColor}`,
            borderRadius: 20,
            padding: 8,
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              width: `${v.battery}%`,
              height: "100%",
              borderRadius: 10,
              background: barColor,
              boxShadow: `0 0 24px ${barColor}`,
            }}
          />
        </div>

        <div
          style={{
            fontFamily: FONT_MONO,
            fontWeight: 800,
            fontSize: 52,
            color: COLORS.alert,
            opacity: flash,
            letterSpacing: 4,
          }}
        >
          ⚠ SOBREESCALFAMENT ⚠
        </div>
      </div>
    </Stage>
    <AbsoluteFill
      style={{
        boxShadow: `inset 0 0 260px ${COLORS.alert}`,
        opacity: interpolate(flash, [0, 1], [0, 0.55]),
        pointerEvents: "none",
      }}
    />
    </>
  );
};
