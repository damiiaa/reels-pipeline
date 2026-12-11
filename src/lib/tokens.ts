import {Easing} from "remotion";

/** Tokens de disseny (veure AGENTS.md) */
export const COLORS = {
  bg: "#07090E",
  cyan: "#00F5D4",
  violet: "#8B5CF6",
  amber: "#F59E0B",
  muted: "#A3A8AD",
  alert: "#FF3B5C",
  grid: "rgba(0, 245, 212, 0.03)",
  subtitleBar: "rgba(0, 0, 0, 0.6)",
  formulaBg: "rgba(0, 0, 0, 0.8)",
} as const;

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 60,
  /** Límit dur del Reel (s). Ideal 45-60 s; marge fins a 80 s. */
  maxSeconds: 80,
} as const;

/** Física elàstica estàndard per a spring() */
export const SPRING_CONFIG = {damping: 20, stiffness: 150} as const;

/** Un canvi visual cada 2-2.5 s */
export const VISUAL_CHANGE_MS = 2250;

/** Zona segura 9:16 (85% interior) */
export const SAFE = {
  left: Math.round(VIDEO.width * 0.075),
  right: Math.round(VIDEO.width * 0.075),
  top: Math.round(VIDEO.height * 0.075),
  bottom: Math.round(VIDEO.height * 0.075),
  width: Math.round(VIDEO.width * 0.85),
  height: Math.round(VIDEO.height * 0.85),
} as const;

/** Barra de subtítols: 15% del viewport */
export const SUBTITLE_BAR_HEIGHT = Math.round(VIDEO.height * 0.15);

export const easeOutCubic = Easing.out(Easing.cubic);
export const easeInCubic = Easing.in(Easing.cubic);
export const easeInOutCubic = Easing.inOut(Easing.cubic);

export const FONT_MONO = "'SF Mono', Menlo, Monaco, Consolas, 'Courier New', monospace";
export const FONT_SANS = "Inter, 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const SFX_NAMES = ["pop", "whoosh", "click", "impact", "alert", "keyboard", "swipe", "zap", "ding"] as const;
