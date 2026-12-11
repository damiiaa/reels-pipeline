import type {SFX_NAMES} from "./tokens";

export type Word = {word: string; start: number; end: number};

/** Format de public/audio/timestamps.json (generat per scripts/transcribe.py) */
export type Timestamps = {
  duration: number;
  full_text: string;
  /** Ruta dins de public/ de l'àudio transcrit (p. ex. "audio/veu.wav"). */
  audio?: string;
  words: Word[];
};

export type SfxName = (typeof SFX_NAMES)[number];

export type SfxCue = {keyword: string; file: SfxName};

export type StoryboardScene = {
  id: string;
  /** Inici nominal (s), només com a recurs si no es troba l'ancora a la veu */
  start: number;
  duration: number;
  /** Text exacte de la veu d'aquesta escena (el mateix que `**VEU:**` de guio_actual.md) */
  voice: string;
  visual?: string;
  visuals?: string[];
  details?: string;
  sfx: SfxCue[];
  /** v2: "story" (escenari a pantalla completa + personatges grans) o "math" (negre neó + simulació). */
  look?: "story" | "math";
  /** v2: id d'escenari (BACKDROP_KINDS) per a escenes story. */
  backdrop?: string;
  mood?: string;
  /** v2: personatges de l'escena (kind de CHARACTER_KINDS; expressions de EXPRESSIONS; states de BODY_STATES). */
  characters?: Array<{kind: string; framing?: "full" | "bust" | "face"; expressions?: string[]; states?: string[]; role?: string}>;
  /** v2: objectes grans (PROP_KINDS). */
  props?: string[];
  /** v2: què fa la cabra en aquesta escena. */
  cabra?: {rol?: string; gestures?: string[]; expressions?: string[]};
};

/** v2: recurs visual que no existeix al kit i s'ha d'implementar (Fase 1 el declara; Fase 3 · PAS 0 l'implementa). */
export type StoryboardNewAsset = {tipus: "personatge" | "escenari" | "prop" | "expressio" | "estat" | "gest"; id: string; descripcio: string};

export type Storyboard = {
  title: string;
  width: number;
  height: number;
  fps: number;
  durationTotal: number;
  scenes: StoryboardScene[];
  transitions: string[];
  visualStyle: string;
  colorPalette: string[];
  /** Proposta de l'agent: si apareix la mascota (cabra) i per què. Opcional. */
  mascota?: {apareix: boolean; rol?: "narradora" | "explica" | "hook" | "cta" | "cap"; nota?: string};
  /** 2 = storyboard amb estètica v2 (look/backdrop/characters…). Absent = llegat. */
  version?: 2;
  /** v2: assets nous que el guió necessita i encara no existeixen al kit. */
  nous?: StoryboardNewAsset[];
};

export type ResolvedSfx = {
  file: SfxName;
  keyword: string;
  /** Segon exacte en què comença la paraula clau a la veu */
  time: number;
  /** true = Whisper ha entès aquesta paraula; false = temps aproximat entre paraules veïnes */
  exact: boolean;
};

export type ResolvedScene = {
  scene: StoryboardScene;
  /** Segons (relatius a l'àudio) */
  start: number;
  end: number;
};

export type AlignmentResult = {
  /** Paraules del GUIÓ (text correcte) amb el temps real de la veu */
  words: Word[];
  scenes: ResolvedScene[];
  sfx: ResolvedSfx[];
  /** Paraules clau del storyboard que no s'han trobat al text del guió */
  missingKeywords: string[];
  /** % de paraules del guió que Whisper ha reconegut amb exactitud */
  exactRatio: number;
};

export type MathReelProps = {
  timestamps: Timestamps;
  /** Ruta dins de public/ (p. ex. "audio/veu.mp3") o null si encara no hi ha veu */
  voiceFile: string | null;
  /** false = render de neteja sense subtítols (per muntar la versió final amb música) */
  showSubtitles?: boolean;
  /** Posició dels subtítols: "bottom" (per defecte als vídeos antics) o "top" (per defecte a ReelStageV2). */
  captionPosition?: "bottom" | "top";
  /** true = overlay de control de zones segures; no ha d'anar al render final */
  safeOverlay?: boolean;
  /** Multiplicador del volum dels SFX (v2; per defecte 1 = SFX_MASTER). P. ex. 0.6 per baixar-los encara més. */
  sfxGain?: number;
  /** Marge (s) de cua després de l'última paraula perquè la veu acabi de sonar abans del bucle. Per defecte 0.02 */
  loopTailS?: number;
};
