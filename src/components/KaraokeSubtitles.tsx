import React, {useMemo} from "react";
import {spring, useCurrentFrame, useVideoConfig} from "remotion";
import {createTikTokStyleCaptions, type Caption} from "@remotion/captions";
import type {Word} from "../lib/types";
import {COLORS, FONT_SANS, SAFE, SPRING_CONFIG, SUBTITLE_BAR_HEIGHT} from "../lib/tokens";

/** Pausa (ms) després de l'última paraula abans d'amagar la pàgina. */
const HIDE_AFTER_MS = 700;

export const wordsToCaptions = (words: Word[]): Caption[] =>
  words.map((w) => ({
    text: ` ${w.word}`,
    startMs: Math.round(w.start * 1000),
    endMs: Math.round(w.end * 1000),
    timestampMs: Math.round(((w.start + w.end) / 2) * 1000),
    confidence: null,
  }));

/** Subtítols karaoke paraula per paraula a la barra inferior segura. */
export const KaraokeSubtitles: React.FC<{words: Word[]}> = ({words}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const tMs = (frame / fps) * 1000;

  const pages = useMemo(
    () => createTikTokStyleCaptions({captions: wordsToCaptions(words), combineTokensWithinMilliseconds: 700}).pages,
    [words],
  );

  let pageIndex = -1;
  for (let i = 0; i < pages.length; i++) {
    if (pages[i].startMs <= tMs) pageIndex = i;
    else break;
  }
  const page = pageIndex >= 0 ? pages[pageIndex] : null;
  const lastEnd = page ? page.tokens[page.tokens.length - 1].toMs : 0;
  const visible = page !== null && tMs <= lastEnd + HIDE_AFTER_MS;

  const pageIn = page
    ? spring({frame: frame - Math.round((page.startMs / 1000) * fps), fps, config: SPRING_CONFIG})
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        width: SAFE.width,
        bottom: SAFE.bottom,
        height: SUBTITLE_BAR_HEIGHT,
        background: COLORS.subtitleBar,
        borderRadius: 28,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 32px",
        boxSizing: "border-box",
      }}
    >
      {visible && page ? (
        <div
          style={{
            transform: `scale(${0.92 + 0.08 * pageIn})`,
            opacity: pageIn,
            textAlign: "center",
            fontFamily: FONT_SANS,
            fontWeight: 800,
            fontSize: 70,
            lineHeight: 1.12,
          }}
        >
          {page.tokens.map((tok, i) => {
            const active = tMs >= tok.fromMs && tMs < tok.toMs;
            const spoken = tMs >= tok.toMs;
            const pop = active
              ? spring({frame: frame - Math.round((tok.fromMs / 1000) * fps), fps, config: SPRING_CONFIG})
              : 1;
            return (
              <span
                key={i}
                style={{
                  display: "inline-block",
                  margin: "0 16px",
                  transformOrigin: "center bottom",
                  color: active ? COLORS.cyan : spoken ? "#FFFFFF" : COLORS.muted,
                  transform: active ? `scale(${1 + 0.07 * pop})` : "scale(1)",
                  textShadow: active ? `0 0 24px ${COLORS.cyan}` : "0 2px 8px rgba(0,0,0,0.8)",
                }}
              >
                {tok.text.trim()}
              </span>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
