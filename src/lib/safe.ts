/**
 * Zones segures i layout compartit per a Reels/TikTok/Shorts (1080x1920).
 * La zona inferior de 420px queda reservada per la UI de la plataforma i els subtítols.
 * Els vídeos nous han de consumir LAYOUT; `tokens.SAFE` només es manté per compatibilitat.
 */
export const PLATFORM_SAFE = {
  tiktok: {top: 220, bottom: 420, sides: 60},
  reels: {top: 220, bottom: 420, sides: 60},
  shorts: {top: 220, bottom: 420, sides: 60},
} as const;

export type Platform = keyof typeof PLATFORM_SAFE;

export const LAYOUT = {
  topSafe: 220,
  hudTop: 240,
  formulaTop: 340,
  plot: {left: 70, right: 1010, top: 470, bottom: 1240},
  captionTop: 1280,
  /** Posició alternativa dins la zona segura superior (mode `captionPosition: "top"`). */
  captionTopAlt: 240,
  captionHeight: 200,
  captionBottom: 1480,
  bottomSafe: 420,
  sideSafe: 60,
} as const;
