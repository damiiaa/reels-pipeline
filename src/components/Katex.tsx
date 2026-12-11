import React, {useEffect, useMemo, useState} from "react";
import {continueRender, delayRender} from "remotion";
import katex from "katex";
import "katex/dist/katex.min.css";
import {COLORS} from "../lib/tokens";

type Props = {
  latex: string;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
  /** Quadre fosc de fórmula (rgba(0,0,0,0.8)) */
  panel?: boolean;
  /** displayMode=false (per a cel·les petites) */
  inline?: boolean;
};

/** Fórmula KaTeX. Bloqueja el render fins que les fonts de KaTeX estan carregades. */
export const Katex: React.FC<Props> = ({latex, size = 64, color = "#FFFFFF", style, panel = false, inline = false}) => {
  const [handle] = useState(() => delayRender("KaTeX fonts"));
  useEffect(() => {
    Promise.all([
      document.fonts.load(`${size}px KaTeX_Main`),
      document.fonts.load(`italic ${size}px KaTeX_Math`),
      document.fonts.load(`${size}px KaTeX_Size2`),
    ])
      .catch(() => undefined)
      .finally(() => continueRender(handle));
  }, [handle, size]);

  const html = useMemo(
    () => katex.renderToString(latex, {throwOnError: false, displayMode: !inline}),
    [latex, inline],
  );

  return (
    <div
      style={{
        fontSize: size,
        color,
        ...(panel
          ? {background: COLORS.formulaBg, borderRadius: 24, padding: "24px 40px", border: `2px solid ${COLORS.violet}55`}
          : {}),
        ...style,
      }}
      dangerouslySetInnerHTML={{__html: html}}
    />
  );
};
