import React from "react";
import {interpolate, spring, useCurrentFrame, useVideoConfig} from "remotion";
import {Katex} from "../components/Katex";
import {COLORS, SPRING_CONFIG, easeOutCubic} from "../lib/tokens";
import {Stage} from "./Stage";

const CELL = {w: 230, h: 150};

const Cell: React.FC<{latex: string; color?: string}> = ({latex, color = "#fff"}) => (
  <div
    style={{
      width: CELL.w,
      height: CELL.h,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: `2px solid ${color}55`,
      borderRadius: 16,
      background: "rgba(139,92,246,0.10)",
    }}
  >
    <Katex latex={latex} size={54} color={color} inline />
  </div>
);

/** Truc secret: matriu de rotació 2×2; una fila es tomba i xoca contra la columna; tota la quadrícula gira. */
export const SecretScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const appear = spring({frame, fps, config: SPRING_CONFIG});
  const flip = spring({frame: frame - 1.4 * fps, fps, config: SPRING_CONFIG});
  const turn = spring({frame: frame - 3.4 * fps, fps, config: SPRING_CONFIG});

  const rowAngle = interpolate(flip, [0, 1], [0, 360], {easing: easeOutCubic});
  const slide = interpolate(flip, [0, 1], [0, 40]);
  const gridAngle = interpolate(turn, [0, 1], [0, 45]);
  const flash = interpolate(frame - 2.2 * fps, [0, 6, 20], [0, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Stage label="PER TANT…">
      <div style={{position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 90, paddingTop: 140}}>
        <div style={{display: "flex", alignItems: "center", gap: 20, transform: `scale(${0.7 + 0.3 * appear})`, opacity: appear}}>
          <div style={{display: "flex", flexDirection: "column", gap: 14, perspective: 900}}>
            <div
              style={{
                display: "flex",
                gap: 14,
                transform: `translateX(${slide}px) rotateX(${rowAngle}deg)`,
                filter: `drop-shadow(0 0 ${12 + flash * 30}px ${COLORS.cyan})`,
              }}
            >
              <Cell latex="\cos\theta" color={COLORS.cyan} />
              <Cell latex="-\sin\theta" color={COLORS.cyan} />
            </div>
            <div style={{display: "flex", gap: 14}}>
              <Cell latex="\sin\theta" />
              <Cell latex="\cos\theta" />
            </div>
          </div>
          <div style={{fontSize: 60, color: COLORS.muted}}>·</div>
          <div
            style={{
              boxShadow: `0 0 ${flash * 50}px ${COLORS.amber}`,
              borderRadius: 16,
              background: flash > 0.2 ? "rgba(245,158,11,0.18)" : "transparent",
            }}
          >
            <Katex latex={"\\begin{pmatrix}x\\\\ y\\end{pmatrix}"} size={76} color={COLORS.amber} inline />
          </div>
        </div>

        <div style={{position: "relative", width: 420, height: 420}}>
          <div style={{position: "absolute", inset: 0, transform: `rotate(${gridAngle}deg)`}}>
            {Array.from({length: 49}, (_, i) => {
              const gx = i % 7;
              const gy = Math.floor(i / 7);
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: gx * 60 + 12,
                    top: gy * 60 + 12,
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    background: gx === 0 || gy === 0 ? COLORS.violet : COLORS.cyan,
                    boxShadow: `0 0 16px ${gx === 0 || gy === 0 ? COLORS.violet : COLORS.cyan}`,
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </Stage>
  );
};
