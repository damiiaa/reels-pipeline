import React from "react";
import {spring, useCurrentFrame, useVideoConfig} from "remotion";
import {COLORS, FONT_MONO, SPRING_CONFIG} from "../lib/tokens";
import {Katex} from "../components/Katex";
import {OrderDemo3D} from "./OrderDemo3D";
import {Stage, STAGE} from "./Stage";

/** Twist: mateixos dos girs, ordre diferent, destí diferent. */
export const TwistScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const reveal = spring({frame: frame - 4.4 * fps, fps, config: SPRING_CONFIG});
  const canvasH = Math.round(STAGE.height * 0.62);

  return (
    <Stage label="PERÒ VIGILA…">
      <div style={{position: "absolute", left: 0, top: 110, width: STAGE.width, height: canvasH}}>
        <OrderDemo3D width={STAGE.width} height={canvasH} />
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          width: STAGE.width,
          top: 110 + canvasH + 10,
          display: "flex",
          justifyContent: "space-around",
          fontFamily: FONT_MONO,
          fontSize: 44,
          fontWeight: 700,
        }}
      >
        <div style={{color: COLORS.cyan, textAlign: "center"}}>
          A·B
          <div style={{fontSize: 34, opacity: reveal}}>↑ sostre</div>
        </div>
        <div style={{color: COLORS.amber, textAlign: "center"}}>
          B·A
          <div style={{fontSize: 34, opacity: reveal}}>→ un costat</div>
        </div>
      </div>
      <div style={{position: "absolute", left: 0, width: STAGE.width, bottom: 0, display: "flex", justifyContent: "center", opacity: reveal}}>
        <Katex latex={"A\\cdot B\\neq B\\cdot A"} size={84} color={COLORS.violet} />
      </div>
    </Stage>
  );
};
