/**
 * Lip-sync determinista a partir dels timestamps reals de la veu (sense TTS ni anàlisi d'àudio).
 * Cada paraula s'obre/tanca aproximadament un cop per síl·laba; la forma (oberta/rodona/ampla)
 * depèn de la vocal de la síl·laba. A les pauses la boca es tanca suaument.
 */
import {clamp2, rnd} from "./style";

export type TalkWord = {start: number; end: number; text?: string; norm?: string};
export type MouthShape = {open: number; round: number; wide: number};

const VOWELS = /[aeiouàèéíòóúïü]+/gi;

const syllables = (text: string): string[] => {
  const m = text.toLowerCase().match(VOWELS);
  return m && m.length ? m : ["a"];
};

const findWord = (words: readonly TalkWord[], t: number): number => {
  let lo = 0;
  let hi = words.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const w = words[mid];
    if (t < w.start) hi = mid - 1;
    else if (t >= w.end) lo = mid + 1;
    else return mid;
  }
  return -1;
};

/**
 * Forma de boca a l'instant `t` dins [from, to). Fora de l'interval o en pauses → tancada.
 * `open` 0..1, `round` 0..1 (o/u), `wide` 0..1 (i/e).
 */
export const mouthAt = (words: readonly TalkWord[] | undefined, t: number, from = -Infinity, to = Infinity): MouthShape => {
  const closed = {open: 0, round: 0, wide: 0};
  if (!words || !words.length || t < from || t >= to) return closed;
  const i = findWord(words, t);
  if (i < 0) {
    // cua suau de tancament (60 ms) després de la paraula anterior
    for (let j = 0; j < words.length; j++) {
      const d = t - words[j].end;
      if (d >= 0 && d < 0.06) return {open: 0.35 * (1 - d / 0.06), round: 0, wide: 0};
    }
    return closed;
  }
  const w = words[i];
  const syl = syllables(w.text ?? w.norm ?? "a");
  const dur = Math.max(0.06, w.end - w.start);
  const ph = ((t - w.start) / dur) * syl.length;
  const k = Math.min(syl.length - 1, Math.floor(ph));
  const frac = ph - Math.floor(ph);
  const v = syl[k][0];
  const amp = 0.6 + 0.4 * rnd(`talk${i}:${k}`);
  const open = Math.pow(Math.sin(Math.PI * clamp2(frac)), 0.6) * amp * (v === "i" || v === "í" ? 0.6 : 1);
  return {
    open: clamp2(open),
    round: "oòóuúü".includes(v) ? 1 : 0,
    wide: "eèéiíï".includes(v) ? 1 : 0,
  };
};

/** Obertura de boca 0..1 (drecera de `mouthAt`). */
export const talkAt = (words: readonly TalkWord[] | undefined, t: number, from?: number, to?: number): number =>
  mouthAt(words, t, from, to).open;

/** true si a `t` hi ha una paraula activa dins [from, to). */
export const isSpeakingAt = (words: readonly TalkWord[] | undefined, t: number, from = -Infinity, to = Infinity): boolean =>
  !!words && t >= from && t < to && findWord(words, t) >= 0;

/** Activitat de veu 0..1 amb marges (pre 80 ms, post 150 ms) i rampes suaus: per al ducking dels SFX. */
export const voiceActivity = (words: readonly TalkWord[] | undefined, t: number, pre = 0.08, post = 0.15, ramp = 0.08): number => {
  if (!words) return 0;
  let v = 0;
  for (const w of words) {
    if (t < w.start - pre - ramp) break;
    const a = w.start - pre;
    const b = w.end + post;
    if (t >= a && t <= b) return 1;
    const d = t < a ? a - t : t - b;
    if (d < ramp) v = Math.max(v, 1 - d / ramp);
  }
  return v;
};
