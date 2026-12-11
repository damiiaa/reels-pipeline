import type {AlignmentResult, ResolvedSfx, StoryboardScene, Word} from "./types";

/** minúscules, sense accents ni puntuació */
export const normalize = (s: string): string =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");

/** "l'ordre" → ["l", "ordre"]: Whisper separa els apòstrofs ("l 'ordre"), així tots dos coincideixen. */
const subTokens = (word: string): string[] =>
  word.split(/['’]/).map(normalize).filter(Boolean);

const levenshtein = (a: string, b: string): number => {
  const dp = Array.from({length: a.length + 1}, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return dp[a.length][b.length];
};

/** Coincidència tolerant (Whisper no transcriu mai exactament el guió). */
export const tokenMatches = (spoken: string, wanted: string): boolean => {
  if (!spoken || !wanted) return false;
  if (spoken === wanted) return true;
  if (Math.min(spoken.length, wanted.length) >= 4 && (spoken.endsWith(wanted) || wanted.endsWith(spoken))) {
    return true;
  }
  const tolerance = wanted.length >= 8 ? 2 : wanted.length >= 4 ? 1 : 0;
  return levenshtein(spoken, wanted) <= tolerance;
};

type ScriptToken = {text: string; wordIdx: number};
type ScriptWord = {display: string; sceneIdx: number; tokens: number[]};

/**
 * Alineació global (Needleman-Wunsch) entre els tokens del guió i els de Whisper.
 * Retorna, per a cada token del guió, l'índex del token de Whisper amb què es
 * correspon (coincidència o substitució) o -1 si és una omissió.
 */
const alignTokens = (
  script: string[],
  heard: string[],
): {map: number[]; exact: boolean[]} => {
  const n = script.length;
  const m = heard.length;
  const MATCH = 2;
  const MISMATCH = -1;
  const GAP = -1;
  const score = Array.from({length: n + 1}, () => new Int32Array(m + 1));
  const trace = Array.from({length: n + 1}, () => new Uint8Array(m + 1)); // 1=diag 2=up 3=left
  for (let i = 1; i <= n; i++) {
    score[i][0] = i * GAP;
    trace[i][0] = 2;
  }
  for (let j = 1; j <= m; j++) {
    score[0][j] = j * GAP;
    trace[0][j] = 3;
  }
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const diag = score[i - 1][j - 1] + (tokenMatches(heard[j - 1], script[i - 1]) ? MATCH : MISMATCH);
      const up = score[i - 1][j] + GAP;
      const left = score[i][j - 1] + GAP;
      const best = Math.max(diag, up, left);
      score[i][j] = best;
      trace[i][j] = best === diag ? 1 : best === up ? 2 : 3;
    }
  }
  const map = new Array<number>(n).fill(-1);
  const exact = new Array<boolean>(n).fill(false);
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    const t = trace[i][j];
    if (i > 0 && j > 0 && t === 1) {
      map[i - 1] = j - 1;
      exact[i - 1] = tokenMatches(heard[j - 1], script[i - 1]);
      i--;
      j--;
    } else if (i > 0 && (j === 0 || t === 2)) {
      i--;
    } else {
      j--;
    }
  }
  return {map, exact};
};

/**
 * Creua el guió (storyboard.scenes[].voice) amb els temps reals de Whisper.
 *
 * - Cada paraula del GUIÓ rep el temps de la paraula de la veu amb què s'alinea
 *   (encara que Whisper l'hagi entès malament); les omeses s'interpolen.
 * - L'inici de cada escena és el de la seva primera paraula.
 * - Cada SFX es dispara a la paraula clau, buscada en ordre dins el text del guió.
 */
export const alignScript = (
  heardWords: Word[],
  scenes: StoryboardScene[],
  totalDuration: number,
): AlignmentResult => {
  // Tokens de Whisper (cada paraula pot donar més d'un token, tots amb el seu temps)
  const heard: string[] = [];
  const heardTime: {start: number; end: number}[] = [];
  for (const w of heardWords) {
    for (const t of subTokens(w.word)) {
      heard.push(t);
      heardTime.push({start: w.start, end: w.end});
    }
  }

  // Paraules i tokens del guió
  const scriptWords: ScriptWord[] = [];
  const scriptTokens: ScriptToken[] = [];
  scenes.forEach((scene, sceneIdx) => {
    for (const raw of scene.voice.split(/\s+/).filter(Boolean)) {
      const toks = subTokens(raw);
      if (toks.length === 0) continue; // p. ex. "…" sol
      const wordIdx = scriptWords.length;
      const tokenIdxs: number[] = [];
      for (const t of toks) {
        tokenIdxs.push(scriptTokens.length);
        scriptTokens.push({text: t, wordIdx});
      }
      scriptWords.push({display: raw, sceneIdx, tokens: tokenIdxs});
    }
  });

  const {map, exact} = alignTokens(
    scriptTokens.map((t) => t.text),
    heard,
  );

  // Temps per token del guió: mapejat o interpolat entre veïns mapejats
  const nTok = scriptTokens.length;
  const tStart = new Array<number>(nTok).fill(NaN);
  const tEnd = new Array<number>(nTok).fill(NaN);
  map.forEach((hj, i) => {
    if (hj >= 0) {
      tStart[i] = heardTime[hj].start;
      tEnd[i] = heardTime[hj].end;
    }
  });
  let i = 0;
  while (i < nTok) {
    if (!Number.isNaN(tStart[i])) {
      i++;
      continue;
    }
    let k = i;
    while (k < nTok && Number.isNaN(tStart[k])) k++;
    const from = i > 0 ? tEnd[i - 1] : 0;
    const to = k < nTok ? tStart[k] : totalDuration;
    const span = Math.max(0, to - from);
    const count = k - i;
    for (let q = 0; q < count; q++) {
      tStart[i + q] = from + (span * q) / count;
      tEnd[i + q] = from + (span * (q + 1)) / count;
    }
    i = k;
  }

  // Paraules del guió amb temps (inici del primer token → final de l'últim), sense solapaments
  const words: Word[] = scriptWords.map((sw) => ({
    word: sw.display,
    start: tStart[sw.tokens[0]],
    end: tEnd[sw.tokens[sw.tokens.length - 1]],
  }));
  for (let w = 0; w < words.length; w++) {
    if (words[w].end < words[w].start) words[w].end = words[w].start + 0.05;
    if (w > 0 && words[w].start < words[w - 1].start) words[w].start = words[w - 1].start;
    if (w > 0 && words[w - 1].end > words[w].start) words[w - 1].end = Math.max(words[w - 1].start, words[w].start);
  }

  // Escenes
  const firstWordOfScene = scenes.map((_, s) => scriptWords.findIndex((sw) => sw.sceneIdx === s));
  const resolvedScenes = scenes.map((scene, s) => {
    const start = s === 0 || firstWordOfScene[s] < 0 ? (s === 0 ? 0 : NaN) : Math.max(0, words[firstWordOfScene[s]].start - 0.05);
    return {scene, start};
  });
  // Escenes sense text (cas límit): hereten l'inici de la següent o el total
  for (let s = resolvedScenes.length - 1; s >= 0; s--) {
    if (Number.isNaN(resolvedScenes[s].start)) {
      resolvedScenes[s].start = s + 1 < resolvedScenes.length ? resolvedScenes[s + 1].start : totalDuration;
    }
  }
  const outScenes = resolvedScenes.map((r, s) => ({
    scene: r.scene,
    start: r.start,
    end: s + 1 < resolvedScenes.length ? resolvedScenes[s + 1].start : totalDuration,
  }));

  // SFX: paraula clau dins el text del guió de la seva escena, en ordre
  const sfx: ResolvedSfx[] = [];
  const missingKeywords: string[] = [];
  scenes.forEach((scene, sceneIdx) => {
    const sceneWordIdxs = scriptWords.map((sw, idx) => (sw.sceneIdx === sceneIdx ? idx : -1)).filter((x) => x >= 0);
    let cursor = 0;
    for (const cue of scene.sfx) {
      const kw = cue.keyword.split(/\s+/).flatMap(subTokens);
      let found = -1;
      for (let a = cursor; a <= sceneWordIdxs.length - kw.length && found < 0; a++) {
        let ok = true;
        for (let b = 0; b < kw.length; b++) {
          const sw = scriptWords[sceneWordIdxs[a + b]];
          const swTokens = sw.tokens.map((t) => scriptTokens[t].text);
          if (!swTokens.some((t) => t === kw[b])) {
            ok = false;
            break;
          }
        }
        if (ok) found = a;
      }
      if (found < 0) {
        missingKeywords.push(`${scene.id}:${cue.keyword}`);
        continue;
      }
      const wi = sceneWordIdxs[found];
      const firstTok = scriptWords[wi].tokens[0];
      sfx.push({file: cue.file, keyword: cue.keyword, time: words[wi].start, exact: exact[firstTok]});
      cursor = found + 1;
    }
  });

  const exactRatio = nTok ? exact.filter(Boolean).length / nTok : 0;
  return {words, scenes: outScenes, sfx, missingKeywords, exactRatio};
};
