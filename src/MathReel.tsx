import React, {useMemo} from "react";
import {
  AbsoluteFill,
  Html5Audio,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {ThreeCanvas} from "@remotion/three";
import * as THREE from "three";
import {Background} from "./components/Background";
import {KaraokeSubtitles} from "./components/KaraokeSubtitles";
import {Katex} from "./components/Katex";
import {Sfx} from "./components/Sfx";
import {normalize} from "./lib/align";
import {COLORS, FONT_MONO, SAFE, SPRING_CONFIG, VIDEO, easeInCubic, easeInOutCubic, easeOutCubic} from "./lib/tokens";
import type {MathReelProps, ResolvedSfx, SfxName, Word} from "./lib/types";

/* ════════════════════════════════════════════════════════════════════════════
 * LA TRAMPA DE LES MATRIUS AL MÒBIL — guions/guio_actual.md
 * 1080x1920 · 60 fps · sincronitzat amb public/audio/timestamps.json
 * ══════════════════════════════════════════════════════════════════════════ */

// ─── Constants de disseny ────────────────────────────────────────────────────
const CORAL = "#FF2A85";
const GRID_BG = "#141A29";
const HUD_FONT = `'JetBrains Mono', ${FONT_MONO}`;

const ROT_SPRING = {stiffness: 200, damping: 15} as const; // gir del mòbil (guió)
const ELASTIC = {stiffness: 150, damping: 11} as const; // obertures elàstiques
const FAST = {stiffness: 260, damping: 26} as const;

/** Càmera 3D: 1 unitat del món (a z=0) = PXU píxels de pantalla. */
const CAM_Z = 10;
const CAM_FOV = 40;
const PXU = VIDEO.height / (2 * CAM_Z * Math.tan(((CAM_FOV / 2) * Math.PI) / 180));
const pxToWorldY = (py: number) => (VIDEO.height / 2 - py) / PXU;
const pxToWorldX = (px: number) => (px - VIDEO.width / 2) / PXU;

/** Posicions verticals del guió */
const HUD_Y = 120;
const FORMULA_Y = 380;
const PHONE_PX_Y = 880;
const GRID_CX = VIDEO.width / 2;
const GRID_CY = 850;
const U = 70; // px per unitat de la quadrícula cartesiana

const PHONE_Y = pxToWorldY(PHONE_PX_Y);
const MAT_Y = pxToWorldY(GRID_CY);

/** Malla de píxels (cubs) a la pantalla del mòbil */
const COLS = 16;
const ROWS = 32;
const N = COLS * ROWS;
const SCREEN_STEP = 0.11;
const CUBE = 0.075;
const MAT_COL = 0.1;
const MAT_ROW = 0.12;
const HERO = 16 * COLS + 8; // el píxel de prova del Bloc 4
const HERO_X = pxToWorldX(GRID_CX + 3 * U);
const HERO_Y = pxToWorldY(GRID_CY - 2 * U);
const CPU_Y = 2.5;
const BRUTE_RATE = 14; // píxels/segon "a mà": lentíssim

const SCREEN_PIXELS = 1080 * 1920; // 2,073,600
const SLOT_OUT = 0.3;

// ─── Utilitats ───────────────────────────────────────────────────────────────
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** spring() que comença exactament al frame del trigger (0 abans). */
const S = (
  frame: number,
  fps: number,
  startSec: number,
  config: {damping: number; stiffness: number} = SPRING_CONFIG,
): number => {
  const f = frame - Math.round(startSec * fps);
  return f < 0 ? 0 : spring({frame: f, fps, config});
};

const ramp = (t: number, a: number, b: number, easing: (x: number) => number = (x) => x): number =>
  interpolate(t, [a, Math.max(b, a + 1e-6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });

const decay = (t: number, start: number, k = 5) => (t < start ? 0 : Math.exp(-(t - start) * k));

const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");
const fmtTime = (sec: number) => {
  const s = Math.max(0, sec);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${(s - m * 60).toFixed(2).padStart(5, "0")}`;
};

// ─── Triggers: temps reals de la veu (timestamps.json) ──────────────────────
const SEARCH_WINDOW = 4;

/**
 * Busca la paraula (normalitzada) més propera al temps de referència dins
 * d'una finestra de ±4 s. Si Whisper no la té, fa servir el temps de referència.
 */
const findWord = (words: Word[], candidates: string[], approx: number): {start: number; end: number} => {
  const targets = candidates.map(normalize);
  let best: Word | null = null;
  let bestD = Infinity;
  for (const w of words) {
    if (!targets.includes(normalize(w.word))) continue;
    const d = Math.abs(w.start - approx);
    if (d <= SEARCH_WINDOW && d < bestD) {
      best = w;
      bestD = d;
    }
  }
  return best ? {start: best.start, end: best.end} : {start: approx, end: approx + 0.3};
};

const buildCues = (words: Word[]) => {
  const at = (c: string | string[], approx: number) => findWord(words, Array.isArray(c) ? c : [c], approx);
  return {
    // BLOC 1
    tombes: at("tombes", 0.66).start,
    dosMilions: at("dos", 3.06).start,
    pixels: at(["píxels", "pixels"], 3.82).start,
    // BLOC 2
    processador: at("processador", 8.18).start,
    cadaPunt: at("cada", 10.0).start,
    cadaPuntEnd: at("segon", 12.64).end,
    congelada: at("congelada", 14.34).start,
    bateria: at("bateria", 15.3).start,
    // BLOC 3
    trampa: at("trampa", 19.86).start,
    espai: at("espai", 23.94).start,
    coordenades: at("totes", 24.86).start,
    matriu: at("matriu", 27.14).start,
    multiplica: at("multiplica", 28.1).start,
    alhora1: at("alhora", 29.12).start,
    // BLOC 4
    pixel1: at(["píxel", "pixel"], 32.22).start,
    p32: at("3", 33.34).start,
    rotacio: at("matriu", 39.02).start,
    n0a: at("0", 43.2).start,
    nm1: at("1", 43.52).start,
    n1: at("1", 44.38).start,
    n0b: at("0", 45.26).start,
    multipliques: at("multipliques", 46.36).start,
    resultat: at("2", 52.06).start,
    botar: at(["botar", "saltar", "votar"], 54.9).start,
    landing: at("directe", 55.24).end,
    // BLOC 5
    targeta: at(["targeta", "tarjeta", "tergeta"], 58.36).start,
    milions: at("tots", 61.76).start,
    multiplica2: at("multiplica", 63.52).start,
    alhora2: at(["alhora", "hora"], 64.14).start,
    zeros: at("4", 68.24).start,
    gira: at("gira", 70.26).start,
    cadaVegada: at("cada", 70.7).start,
  };
};
type Cues = ReturnType<typeof buildCues>;

/** Índex del píxel que el processador està movent "a mà" (−1 = encara no). */
const bruteIndex = (t: number, C: Cues): number => {
  if (t < C.cadaPunt) return -1;
  const dt = Math.min(t, C.congelada) - C.cadaPunt;
  // ritme irregular (glitch) però monòton
  return Math.min(N - 1, Math.max(0, Math.floor(BRUTE_RATE * dt - 0.8 * Math.sin(dt * 6))));
};

/** 0 → 1 durant l'últim tram: tot torna exactament a l'estat del frame 0. */
const loopBlend = (t: number, C: Cues, end: number, fps: number) =>
  ramp(t, C.cadaVegada, end - 1 / fps, easeInOutCubic);

// ─── Subtítols: el que es diu, net ──────────────────────────────────────────
const SUBTITLE_FIXES: Record<string, string> = {
  tarjeta: "targeta",
  tergeta: "targeta",
  pixels: "píxels",
  "és gracis": "és gràcies a",
  gracis: "gràcies a",
  "l'hora": "alhora",
  votar: "botar",
  oposició: "posició",
};

const cleanSubtitleWords = (words: Word[]): Word[] => {
  const merged: Word[] = [];
  for (const w of words) {
    const text = w.word.replace(/[*"“”«»]/g, "").trim();
    if (!text) continue;
    const prev = merged.length > 0 ? merged[merged.length - 1] : null;
    // l + 'instant → l'instant
    if (prev && /^['’]/.test(text)) {
      prev.word = `${prev.word}'${text.slice(1)}`;
      prev.end = w.end;
      continue;
    }
    // girar + -lo → girar-lo
    if (prev && /^-[a-zà-ÿ]/i.test(text)) {
      prev.word = `${prev.word}${text}`;
      prev.end = w.end;
      continue;
    }
    // 3 + ,2 → (3, 2)
    const coord = text.match(/^,\s*([−–-]?\d+)/);
    if (prev && coord && /^[−–-]?\d+$/.test(prev.word)) {
      prev.word = `(${prev.word}, ${coord[1]})`;
      prev.end = w.end;
      continue;
    }
    merged.push({word: text, start: w.start, end: w.end});
  }

  const out: Word[] = [];
  for (const w of merged) {
    let text = w.word
      .replace(/\.\.\.$/, "…")
      .replace(/[.,;:]+$/, "")
      .replace(/[–-](?=\d)/g, "−");
    const fix = SUBTITLE_FIXES[text.toLowerCase()];
    if (fix) text = fix;
    const parts = text.split(/\s+/).filter(Boolean);
    const span = (w.end - w.start) / Math.max(1, parts.length);
    parts.forEach((p, i) => out.push({word: p, start: w.start + span * i, end: w.start + span * (i + 1)}));
  }
  if (out.length > 0) out[0].word = out[0].word.charAt(0).toUpperCase() + out[0].word.slice(1);
  return out;
};

// ─── SFX ────────────────────────────────────────────────────────────────────
const sfxCue = (file: SfxName, keyword: string, time: number): ResolvedSfx => ({
  file,
  keyword,
  time: Math.max(0, time),
  exact: true,
});

const buildSfx = (C: Cues, fps: number) => {
  const main: ResolvedSfx[] = [
    sfxCue("whoosh", "tombes", C.tombes),
    sfxCue("pop", "píxels", C.pixels),
    sfxCue("pop", "píxels", C.pixels + 5 / fps),
    sfxCue("pop", "píxels", C.pixels + 10 / fps),
    sfxCue("alert", "congelada", C.congelada),
    sfxCue("whoosh", "trampa", C.trampa),
    sfxCue("whoosh", "matriu", C.matriu),
    sfxCue("pop", "menys dos, tres", C.resultat),
    sfxCue("whoosh", "botar", C.botar),
    sfxCue("impact", "aterratge", C.landing),
  ];
  const soft: ResolvedSfx[] = [sfxCue("impact", "trampa", C.trampa)];
  const clicks: ResolvedSfx[] = [];
  const f0 = Math.round(C.cadaPunt * fps);
  const f1 = Math.round(C.cadaPuntEnd * fps);
  for (let f = f0; f < f1; f += 5) clicks.push(sfxCue("click", "cada punt", f / fps));
  return {main, soft, clicks};
};

// ─── Escena 3D (Three.js) ───────────────────────────────────────────────────
const CUBE_GEO = new THREE.BoxGeometry(1, 1, 1);
const BEAM_GEO = new THREE.BoxGeometry(1, 1, 1);
const PHONE_EDGES = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.02, 4.02, 0.17));
const UP = new THREE.Vector3(0, 1, 0);
const CPU_POS = new THREE.Vector3(0, CPU_Y, 0.3);

const C_CYAN = new THREE.Color(COLORS.cyan);
const C_VIOLET = new THREE.Color(COLORS.violet);
const C_CORAL = new THREE.Color(CORAL);
const C_WHITE = new THREE.Color(1, 1, 1);

const CUBE_RND = Array.from({length: N}, (_, i) => random(`cube-${i}`));
/** Brillantor de la "imatge" inicial a la pantalla (frame 0) */
const B0 = Array.from({length: N}, (_, i) => {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  const d = Math.hypot(c - (COLS - 1) / 2, (r - ROWS * 0.62) * 0.8);
  const ring = 0.5 + 0.5 * Math.cos(d * 0.9);
  return 0.14 + 0.42 * ring * Math.exp(-d * 0.05);
});

type LayerProps = {frame: number; fps: number; t: number; C: Cues};

const Stage3D: React.FC<LayerProps & {end: number}> = ({frame, fps, t, C, end}) => {
  const cubes = useMemo(() => {
    const mat = new THREE.MeshBasicMaterial({color: 0xffffff, toneMapped: false});
    const mesh = new THREE.InstancedMesh(CUBE_GEO, mat, N);
    mesh.frustumCulled = false;
    for (let i = 0; i < N; i++) mesh.setColorAt(i, C_WHITE);
    return mesh;
  }, []);
  const beams = useMemo(
    () =>
      [0, 1, 2].map(() => {
        const m = new THREE.Mesh(
          BEAM_GEO,
          new THREE.MeshBasicMaterial({color: CORAL, transparent: true, toneMapped: false}),
        );
        m.frustumCulled = false;
        return m;
      }),
    [],
  );
  const scratch = useMemo(
    () => ({dummy: new THREE.Object3D(), col: new THREE.Color(), tmp: new THREE.Color(), v: new THREE.Vector3()}),
    [],
  );

  // ── Paràmetres globals ──
  const lb = loopBlend(t, C, end, fps);
  const angle = mix(
    THREE.MathUtils.degToRad(-90 * S(frame, fps, C.tombes, ROT_SPRING) + 90 * S(frame, fps, C.gira, ROT_SPRING)),
    0,
    lb,
  );
  const zoom = mix(1 + 0.55 * S(frame, fps, C.dosMilions) - 0.55 * S(frame, fps, C.processador), 1, lb);
  const bru = clamp01(S(frame, fps, C.processador));
  const trampaS = clamp01(S(frame, fps, C.trampa));
  const tilt = -0.55 * bru * (1 - trampaS);
  const tiltY = 0.28 * bru * (1 - trampaS);
  const cleanG = ramp(t, C.trampa, C.trampa + 0.35);
  const phoneOp = clamp01(1 - ramp(t, C.trampa, C.trampa + 0.6) + ramp(t, C.zeros + 0.3, C.zeros + 1.0));
  const cpuOp = bru * (1 - cleanG);
  const frozen = t >= C.congelada && t < C.trampa;

  const glitchOn = t >= C.cadaPunt && t < C.congelada;
  const gSeed = Math.floor(frame / 4);
  const jx = glitchOn && random(`gj-${gSeed}`) > 0.6 ? (random(`gx-${gSeed}`) - 0.5) * 0.22 : 0;

  const kInt = bruteIndex(t, C);
  const rotM = (Math.PI / 2) * S(frame, fps, C.milions);
  const ms = 1 - 0.2 * clamp01(S(frame, fps, C.milions));
  const waveR = t >= C.trampa ? (t - C.trampa) * 11 : -1;
  const pulse = Math.min(
    1,
    decay(t, C.multiplica) +
      decay(t, C.alhora1) +
      decay(t, C.milions) +
      decay(t, C.multiplica2) +
      decay(t, C.alhora2),
  );
  const heroP = t < C.targeta ? S(frame, fps, C.pixel1) : 0;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const cosM = Math.cos(rotM);
  const sinM = Math.sin(rotM);
  const pos = new Float32Array(N * 3);
  const {dummy, col, tmp} = scratch;

  for (let i = 0; i < N; i++) {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    const o = (ROWS - 1 - r) * COLS + c; // ordre seqüencial del mètode brut
    const rnd = CUBE_RND[i];
    const b0 = B0[i];

    // Pantalla del mòbil (segueix el gir i el zoom)
    const lx = (c - (COLS - 1) / 2) * SCREEN_STEP;
    const ly = (r - (ROWS - 1) / 2) * SCREEN_STEP;
    const sx = (lx * cosA - ly * sinA) * zoom;
    const sy = (lx * sinA + ly * cosA) * zoom + PHONE_Y;
    const sz = 0.13 * zoom;

    // Matriu de columnes de vectors (cada fila de la pantalla → una columna)
    const tc = r;
    const tr = c;
    const mx0 = (tc - (ROWS - 1) / 2) * MAT_COL * ms;
    const my0 = (tr - (COLS - 1) / 2) * MAT_ROW * ms;
    const mx = mx0 * cosM - my0 * sinM;
    const my = mx0 * sinM + my0 * cosM + MAT_Y;
    const m1 = S(frame, fps, C.coordenades + (tc / (ROWS - 1)) * 0.35 + rnd * 0.1);
    const m2 = S(frame, fps, C.zeros + 0.4 + rnd * 0.3);
    const morph = m1 * (1 - m2);

    let x = mix(sx, mx, morph);
    let y = mix(sy, my, morph);
    let z = mix(sz, 0, morph);

    // Encesa dels píxels
    const lit = S(frame, fps, C.pixels + rnd * 0.3);
    const bright = mix(b0, 1, clamp01(lit));
    let scale = mix(0.8, 1, lit);
    col.copy(C_CYAN).multiplyScalar(bright);

    // Mètode brut + ona de neteja
    if (bru > 0) {
      const dist = Math.hypot(x, y - PHONE_Y);
      const cl = waveR < 0 ? 0 : clamp01((waveR - dist) / 0.6);
      const amt = bru * (1 - cl);
      if (amt > 0) {
        let bz = 0;
        let bs = 1;
        if (kInt >= 0 && o < kInt) {
          tmp.copy(C_CORAL).multiplyScalar(0.7);
          bz = 0.2;
        } else if (kInt >= 0 && o === kInt) {
          tmp.copy(C_CORAL).lerp(C_WHITE, frozen ? 0.1 : 0.35);
          bz = 0.45;
          bs = 1.9;
        } else {
          tmp.copy(C_CYAN).multiplyScalar(0.45 * bright);
        }
        col.lerp(tmp, amt);
        z += bz * amt;
        scale *= mix(1, bs, amt);
      }
      if (waveR >= 0 && t < C.trampa + 1.5) {
        const front = Math.exp(-((waveR - dist) ** 2) / 0.12);
        col.lerp(C_WHITE, front * 0.8);
      }
    }

    // Columnes alternes amb tint violeta quan formen la matriu
    if (tc % 2 === 1) col.lerp(C_VIOLET, 0.35 * clamp01(morph));

    // Multiplicació "totes alhora"
    col.lerp(C_WHITE, pulse * 0.7);
    scale *= 1 + 0.45 * pulse;

    // Visibilitat (Bloc 4 només queda el píxel de prova)
    let vis: number;
    if (i === HERO) {
      x = mix(x, HERO_X, heroP);
      y = mix(y, HERO_Y, heroP);
      z = mix(z, 0, clamp01(heroP));
      scale *= 1 + 1.2 * clamp01(heroP);
      if (heroP > 0) col.lerp(C_WHITE, 0.3);
      vis = (t < C.p32 ? 1 : 1 - ramp(t, C.p32, C.p32 + 0.35)) + clamp01(S(frame, fps, C.targeta + rnd * 0.4));
    } else {
      vis =
        clamp01(1 - S(frame, fps, C.pixel1 + rnd * 0.35, FAST)) + clamp01(S(frame, fps, C.targeta + rnd * 0.4));
    }
    scale *= Math.min(1, vis);

    // Bucle perfecte: estat exacte del frame 0
    if (lb > 0) {
      x = mix(x, lx, lb);
      y = mix(y, ly + PHONE_Y, lb);
      z = mix(z, 0.13, lb);
      scale = mix(scale, 0.8, lb);
      tmp.copy(C_CYAN).multiplyScalar(b0);
      col.lerp(tmp, lb);
    }

    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, angle * (1 - clamp01(morph)));
    dummy.scale.setScalar(Math.max(0, CUBE * scale));
    dummy.updateMatrix();
    cubes.setMatrixAt(i, dummy.matrix);
    cubes.setColorAt(i, col);
  }
  cubes.instanceMatrix.needsUpdate = true;
  if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;

  // Feixos corall: el processador movent píxels un per un
  const beamOp = bru * (1 - cleanG) * (frozen ? (frame % 10 < 5 ? 1 : 0.25) : 1);
  beams.forEach((beam, j) => {
    const o = kInt - j;
    const show = t >= C.cadaPunt && o >= 0 && beamOp > 0.001;
    beam.visible = show;
    if (!show) return;
    const oc = Math.min(o, N - 1);
    const i = (ROWS - 1 - Math.floor(oc / COLS)) * COLS + (oc % COLS);
    const target = scratch.v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
    const dir = target.clone().sub(CPU_POS);
    const len = Math.max(0.001, dir.length());
    beam.position.copy(CPU_POS).addScaledVector(dir, 0.5);
    beam.quaternion.setFromUnitVectors(UP, dir.normalize());
    beam.scale.set(0.028, len, 0.028);
    beam.material.opacity = beamOp * [1, 0.5, 0.25][j];
  });

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[2, 4, 6]} intensity={1.6} />
      <group position={[jx, 0, 0]} rotation={[tilt, tiltY, 0]}>
        {/* Smartphone */}
        <group position={[0, PHONE_Y, 0]} rotation={[0, 0, angle]} scale={zoom} visible={phoneOp > 0.002}>
          <mesh>
            <boxGeometry args={[2.0, 4.0, 0.16]} />
            <meshStandardMaterial color="#10131c" metalness={0.6} roughness={0.35} transparent opacity={phoneOp} />
          </mesh>
          <mesh position={[0, 0, 0.081]}>
            <planeGeometry args={[1.84, 3.84]} />
            <meshBasicMaterial color="#03060c" transparent opacity={phoneOp} />
          </mesh>
          <mesh position={[0, 1.8, 0.083]}>
            <planeGeometry args={[0.46, 0.09]} />
            <meshBasicMaterial color="#000000" transparent opacity={phoneOp} />
          </mesh>
          <lineSegments geometry={PHONE_EDGES}>
            <lineBasicMaterial color={COLORS.cyan} transparent opacity={phoneOp * 0.9} toneMapped={false} />
          </lineSegments>
        </group>

        {/* Píxels */}
        <primitive object={cubes} />

        {/* CPU + feixos */}
        {beams.map((b, j) => (
          <primitive key={j} object={b} />
        ))}
        <mesh position={[0, CPU_Y, 0.3]} visible={cpuOp > 0.002}>
          <boxGeometry args={[0.7, 0.4, 0.12]} />
          <meshBasicMaterial color={COLORS.amber} transparent opacity={cpuOp} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
};

// ─── Capes 2D ───────────────────────────────────────────────────────────────

/** Quadrícula cartesiana de fons #141A29 */
const CartesianBackdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundImage: `linear-gradient(${GRID_BG} 2px, transparent 2px), linear-gradient(90deg, ${GRID_BG} 2px, transparent 2px)`,
      backgroundSize: "120px 120px",
      backgroundPosition: `${GRID_CX % 120}px ${GRID_CY % 120}px`,
      opacity: 0.55,
    }}
  />
);

/** Quadrícula violeta elàstica (Bloc 3) + punt de prova i salt de 90° (Bloc 4) */
const GridLayer: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  if (t < C.espai) return null;
  const gIn = S(frame, fps, C.espai, ELASTIC);
  const fuse = ramp(t, C.zeros + 0.9, C.zeros + 1.8, easeInCubic);
  if (fuse >= 1) return null;

  const dt = t - C.espai;
  const skew = 7 * Math.exp(-dt * 3) * Math.sin(dt * 16);
  const sinceLand = t - C.landing;
  const shakeAmp = sinceLand >= 0 ? 18 * Math.exp(-sinceLand * 9) : 0;
  const shakeX = shakeAmp * Math.sin(sinceLand * 70);
  const shakeY = shakeAmp * Math.cos(sinceLand * 55);
  const scale = Math.max(0, gIn) * (1 - 0.88 * fuse);
  const focus = ramp(t, C.pixel1, C.pixel1 + 0.5);
  const lineOp = 0.28 + 0.27 * focus;

  const vLines: React.ReactNode[] = [];
  for (let i = -6; i <= 6; i++) {
    const x = GRID_CX + i * U;
    vLines.push(
      <line
        key={`v${i}`}
        x1={x}
        y1={GRID_CY - 5 * U}
        x2={x}
        y2={GRID_CY + 5 * U}
        stroke={COLORS.violet}
        strokeWidth={i === 0 ? 4 : 2}
        opacity={i === 0 ? 1 : lineOp}
      />,
    );
  }
  const hLines: React.ReactNode[] = [];
  for (let j = -5; j <= 5; j++) {
    const y = GRID_CY - j * U;
    hLines.push(
      <line
        key={`h${j}`}
        x1={GRID_CX - 6 * U}
        y1={y}
        x2={GRID_CX + 6 * U}
        y2={y}
        stroke={COLORS.violet}
        strokeWidth={j === 0 ? 4 : 2}
        opacity={j === 0 ? 1 : lineOp}
      />,
    );
  }
  const ticks: React.ReactNode[] = [];
  for (let i = -5; i <= 5; i++) {
    if (i === 0) continue;
    ticks.push(
      <text
        key={`tx${i}`}
        x={GRID_CX + i * U}
        y={GRID_CY + 30}
        fill={COLORS.muted}
        fontSize={22}
        fontFamily={HUD_FONT}
        textAnchor="middle"
        opacity={0.4 + 0.4 * focus}
      >
        {i}
      </text>,
    );
  }
  for (let j = -4; j <= 4; j++) {
    if (j === 0) continue;
    ticks.push(
      <text
        key={`ty${j}`}
        x={GRID_CX - 14}
        y={GRID_CY - j * U + 8}
        fill={COLORS.muted}
        fontSize={22}
        fontFamily={HUD_FONT}
        textAnchor="end"
        opacity={0.4 + 0.4 * focus}
      >
        {j}
      </text>,
    );
  }

  // ── Punt de prova (3,2) → (−2,3) ──
  let point: React.ReactNode = null;
  const pointFade = 1 - ramp(t, C.targeta, C.targeta + 0.5);
  if (t >= C.p32 && pointFade > 0) {
    const pin = S(frame, fps, C.p32, ELASTIC);
    const jump = ramp(t, C.botar, C.landing, easeInCubic);
    const landed = t >= C.landing;
    const th0 = Math.atan2(2, 3);
    const th = th0 + (jump * Math.PI) / 2;
    const rr = Math.sqrt(13) * U;
    const px = GRID_CX + rr * Math.cos(th);
    const py = GRID_CY - rr * Math.sin(th);
    const x0 = GRID_CX + 3 * U;
    const y0 = GRID_CY - 2 * U;
    const tx = GRID_CX - 2 * U;
    const ty = GRID_CY - 3 * U;
    const accent = landed ? COLORS.amber : COLORS.cyan;
    const ring = sinceLand >= 0 && sinceLand < 0.6 ? sinceLand / 0.6 : -1;
    const markerOn = t >= C.resultat && !landed;
    const pulseM = 1 + 0.15 * Math.sin((t - C.resultat) * 10);
    const landBump = sinceLand >= 0 ? 1 + 0.6 * Math.exp(-sinceLand * 7) : 1;
    const showProj = jump === 0 || landed;

    point = (
      <g opacity={pointFade}>
        {showProj ? (
          <g opacity={0.55 * clamp01(pin)}>
            <line x1={px} y1={py} x2={px} y2={GRID_CY} stroke={accent} strokeWidth={3} strokeDasharray="10 10" />
            <line x1={px} y1={py} x2={GRID_CX} y2={py} stroke={accent} strokeWidth={3} strokeDasharray="10 10" />
          </g>
        ) : null}
        <line
          x1={GRID_CX}
          y1={GRID_CY}
          x2={px}
          y2={py}
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          opacity={clamp01(pin)}
        />
        {jump > 0 ? (
          <>
            <circle cx={x0} cy={y0} r={14} fill="none" stroke={COLORS.cyan} strokeWidth={3} opacity={0.45} />
            <path
              d={`M ${x0} ${y0} A ${rr} ${rr} 0 0 0 ${px} ${py}`}
              fill="none"
              stroke={COLORS.amber}
              strokeWidth={10}
              strokeLinecap="round"
              filter="url(#glow)"
            />
          </>
        ) : null}
        {markerOn ? (
          <circle
            cx={tx}
            cy={ty}
            r={28 * pulseM}
            fill="none"
            stroke={COLORS.amber}
            strokeWidth={4}
            strokeDasharray="8 8"
            opacity={0.85}
          />
        ) : null}
        {ring >= 0 ? (
          <circle
            cx={tx}
            cy={ty}
            r={24 + 170 * ring}
            fill="none"
            stroke={COLORS.amber}
            strokeWidth={8 * (1 - ring)}
            opacity={1 - ring}
          />
        ) : null}
        <circle cx={px} cy={py} r={Math.max(0, 18 * pin * landBump)} fill={accent} filter="url(#glow)" />
        {t < C.botar ? (
          <text
            x={x0 + 34}
            y={y0 - 26}
            fill={COLORS.cyan}
            fontSize={42}
            fontWeight={700}
            fontFamily={HUD_FONT}
            opacity={clamp01(pin)}
          >
            (3, 2)
          </text>
        ) : null}
        {landed ? (
          <text
            x={tx - 34}
            y={ty - 26}
            fill={COLORS.amber}
            fontSize={42}
            fontWeight={700}
            fontFamily={HUD_FONT}
            textAnchor="end"
          >
            (−2, 3)
          </text>
        ) : null}
      </g>
    );
  }

  return (
    <AbsoluteFill
      style={{
        opacity: clamp01(gIn * 1.5) * (1 - fuse),
        transform: `translate(${shakeX}px, ${shakeY + (PHONE_PX_Y - GRID_CY) * fuse}px) scale(${scale}) skewX(${skew}deg)`,
        transformOrigin: `${GRID_CX}px ${GRID_CY}px`,
      }}
    >
      <svg width={VIDEO.width} height={VIDEO.height} viewBox={`0 0 ${VIDEO.width} ${VIDEO.height}`}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {hLines}
        {vLines}
        {ticks}
        {point}
      </svg>
    </AbsoluteFill>
  );
};

/** Claudàtors que emmarquen la "matriu de columnes de vectors" */
const MatrixBrackets: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  const a = clamp01(S(frame, fps, C.coordenades + 0.3)) * (1 - ramp(t, C.pixel1, C.pixel1 + 0.4));
  const b = ramp(t, C.targeta, C.targeta + 0.5) * (1 - ramp(t, C.zeros, C.zeros + 0.5));
  const op = Math.min(1, a + b);
  if (op <= 0.001) return null;
  const rot = 90 * S(frame, fps, C.milions);
  const ms = 1 - 0.2 * clamp01(S(frame, fps, C.milions));
  const W = ((ROWS - 1) * MAT_COL + CUBE) * PXU + 70;
  const H = ((COLS - 1) * MAT_ROW + CUBE) * PXU + 60;
  const side: React.CSSProperties = {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 34,
    borderTop: `6px solid ${COLORS.violet}`,
    borderBottom: `6px solid ${COLORS.violet}`,
    boxShadow: `0 0 18px ${COLORS.violet}88`,
  };
  return (
    <div
      style={{
        position: "absolute",
        left: GRID_CX,
        top: GRID_CY,
        width: W,
        height: H,
        opacity: op,
        transform: `translate(-50%, -50%) rotate(${-rot}deg) scale(${ms})`,
      }}
    >
      <div style={{...side, left: 0, borderLeft: `6px solid ${COLORS.violet}`}} />
      <div style={{...side, right: 0, borderRight: `6px solid ${COLORS.violet}`}} />
    </div>
  );
};

/** Fórmula KaTeX a Y=380 amb entrada elàstica */
const FormulaSlot: React.FC<
  LayerProps & {
    from: number;
    to: number;
    latex: string;
    size: number;
    border: string;
    elasticX?: boolean;
    bump?: number;
    fuse?: number;
    glow?: number;
  }
> = ({frame, fps, t, from, to, latex, size, border, elasticX = false, bump = 0, fuse = 0, glow = 0}) => {
  if (t < from || t >= to + SLOT_OUT) return null;
  const inP = S(frame, fps, from, ELASTIC);
  const out = ramp(t, to, to + SLOT_OUT, easeInCubic);
  const k = (1 + bump) * (1 - 0.9 * fuse);
  const sx = (elasticX ? inP : mix(0.4, 1, inP)) * k;
  const sy = (elasticX ? mix(0.6, 1, Math.min(1, inP)) : mix(0.4, 1, inP)) * k;
  const opacity = clamp01(inP * 2) * (1 - out) * (1 - fuse);
  return (
    <div
      style={{
        position: "absolute",
        left: VIDEO.width / 2,
        top: FORMULA_Y,
        opacity,
        transform: `translate(-50%, -50%) translateY(${fuse * (PHONE_PX_Y - FORMULA_Y)}px) scale(${sx}, ${sy})`,
      }}
    >
      <Katex
        latex={`\\displaystyle ${latex}`}
        size={size}
        color="#FFFFFF"
        inline
        panel
        style={{
          whiteSpace: "nowrap",
          border: `3px solid ${border}`,
          boxShadow: `0 0 ${30 + 70 * glow}px ${border}${glow > 0.05 ? "CC" : "55"}`,
        }}
      />
    </div>
  );
};

const tc = (hex: string, body: string) => `\\textcolor{${hex}}{${body}}`;
const Q = tc(COLORS.muted, "?");

const Formulas: React.FC<LayerProps> = (props) => {
  const {t, C} = props;
  const F1 =
    `\\begin{bmatrix} ${tc(COLORS.violet, "\\text{Matriu de}")} \\\\ ${tc(COLORS.violet, "\\text{Transformació}")} \\end{bmatrix}` +
    ` \\cdot \\begin{bmatrix} ${tc(COLORS.cyan, "\\text{Tots els}")} \\\\ ${tc(COLORS.cyan, "\\text{Píxels}")} \\end{bmatrix}`;
  const FP = `P = \\begin{bmatrix} ${tc(COLORS.cyan, "3")} \\\\ ${tc(COLORS.cyan, "2")} \\end{bmatrix}`;
  const a = t >= C.n0a ? tc(COLORS.violet, "0") : Q;
  const b = t >= C.nm1 ? tc(CORAL, "-1") : Q;
  const c = t >= C.n1 ? tc(COLORS.violet, "1") : Q;
  const d = t >= C.n0b ? tc(COLORS.violet, "0") : Q;
  const FR = `R_{90^\\circ} = \\begin{bmatrix} ${a} & ${b} \\\\ ${c} & ${d} \\end{bmatrix}`;
  const ROT = `\\begin{bmatrix} ${tc(COLORS.violet, "0")} & ${tc(CORAL, "-1")} \\\\ ${tc(COLORS.violet, "1")} & ${tc(COLORS.violet, "0")} \\end{bmatrix}`;
  const done = t >= C.resultat;
  const rx = done ? tc(COLORS.amber, "-2") : Q;
  const ry = done ? tc(COLORS.amber, "3") : Q;
  const FOP = `${ROT} \\cdot \\begin{bmatrix} ${tc(COLORS.cyan, "3")} \\\\ ${tc(COLORS.cyan, "2")} \\end{bmatrix} = \\begin{bmatrix} ${rx} \\\\ ${ry} \\end{bmatrix}`;

  const glow1 = Math.min(1, decay(t, C.multiplica, 3) + decay(t, C.alhora1, 3));
  const bumpR = 0.08 * Math.min(1, decay(t, C.n0a, 8) + decay(t, C.nm1, 8) + decay(t, C.n1, 8) + decay(t, C.n0b, 8));
  const bumpOp = 0.08 * decay(t, C.resultat, 7);
  const fuse = ramp(t, C.zeros + 0.9, C.zeros + 1.8, easeInCubic);

  return (
    <>
      <FormulaSlot {...props} from={C.matriu} to={C.pixel1} latex={F1} size={50} border={COLORS.violet} elasticX glow={glow1} />
      <FormulaSlot {...props} from={C.p32} to={C.rotacio} latex={FP} size={84} border={COLORS.cyan} />
      <FormulaSlot {...props} from={C.rotacio} to={C.multipliques} latex={FR} size={84} border={COLORS.violet} bump={bumpR} />
      <FormulaSlot
        {...props}
        from={C.multipliques}
        to={C.targeta}
        latex={FOP}
        size={60}
        border={COLORS.amber}
        bump={bumpOp}
        glow={decay(t, C.resultat, 3)}
      />
      <FormulaSlot {...props} from={C.zeros} to={C.zeros + 1.8} latex={ROT} size={96} border={COLORS.violet} fuse={fuse} />
    </>
  );
};

/** Avís de sobrecàrrega (Bloc 2, "congelada") */
const OverloadWarning: React.FC<LayerProps> = ({frame, fps, t, C}) => {
  if (t < C.congelada || t >= C.trampa) return null;
  const dt = t - C.congelada;
  const inS = S(frame, fps, C.congelada, {stiffness: 300, damping: 14});
  const shake = dt < 0.4 ? (random(`ow-${frame}`) - 0.5) * 26 : 0;
  const blink = dt > 0.6 && Math.floor(dt * 4) % 2 === 1 ? 0.55 : 1;
  return (
    <div
      style={{
        position: "absolute",
        left: VIDEO.width / 2,
        top: 480,
        transform: `translate(-50%, -50%) translateX(${shake}px) scale(${mix(0.6, 1, inS)})`,
        opacity: clamp01(inS * 2) * blink,
        padding: "22px 34px",
        background: "rgba(255,42,133,0.14)",
        border: `4px solid ${CORAL}`,
        borderRadius: 16,
        boxShadow: `0 0 40px ${CORAL}AA`,
        fontFamily: HUD_FONT,
        textAlign: "center",
        whiteSpace: "nowrap",
      }}
    >
      <div style={{fontSize: 40, fontWeight: 800, color: CORAL, letterSpacing: 1}}>124,416,000 OPS/SEC - OVERLOAD</div>
      <div style={{fontSize: 26, color: "#FFFFFF", opacity: 0.8, marginTop: 8, letterSpacing: 4}}>SYSTEM FROZEN</div>
    </div>
  );
};

/** Tint vermell mentre el sistema està congelat */
const FreezeTint: React.FC<LayerProps> = ({t, C}) => {
  if (t < C.congelada || t >= C.trampa) return null;
  const op = 0.22 * ramp(t, C.congelada, C.congelada + 0.15);
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        opacity: op,
        background: `radial-gradient(ellipse at 50% 45%, transparent 30%, ${CORAL} 120%)`,
      }}
    />
  );
};

/** Barres de glitch del mètode brut */
const GlitchBars: React.FC<LayerProps> = ({frame, t, C}) => {
  if (t < C.cadaPunt || t >= C.congelada + 0.12) return null;
  const heavy = t >= C.congelada;
  const seed = Math.floor(frame / 3);
  const count = heavy ? 8 : Math.floor(random(`gb-${seed}`) * 4);
  const bars: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const y = 200 + random(`gby-${seed}-${i}`) * 1250;
    const h = 4 + random(`gbh-${seed}-${i}`) * 26;
    const dx = (random(`gbx-${seed}-${i}`) - 0.5) * 80;
    bars.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: dx,
          top: y,
          width: VIDEO.width,
          height: h,
          background: i % 2 === 0 ? CORAL : COLORS.cyan,
          opacity: heavy ? 0.5 : 0.3,
          mixBlendMode: "screen",
        }}
      />,
    );
  }
  return <AbsoluteFill style={{pointerEvents: "none"}}>{bars}</AbsoluteFill>;
};

/** Ona expansiva de neteja ("trampa") */
const Shockwave: React.FC<LayerProps> = ({t, C}) => {
  const p = (t - C.trampa) / 0.9;
  if (p < 0 || p > 1) return null;
  const e = easeOutCubic(p);
  const r = 40 + 1500 * e;
  return (
    <AbsoluteFill style={{pointerEvents: "none"}}>
      <AbsoluteFill style={{background: "#FFFFFF", opacity: 0.35 * clamp01(1 - p * 4)}} />
      <div
        style={{
          position: "absolute",
          left: GRID_CX - r,
          top: PHONE_PX_Y - r,
          width: r * 2,
          height: r * 2,
          borderRadius: "50%",
          border: `${2 + 12 * (1 - p)}px solid ${COLORS.cyan}`,
          boxShadow: `0 0 60px ${COLORS.cyan}, inset 0 0 60px ${COLORS.cyan}66`,
          opacity: 1 - p,
        }}
      />
    </AbsoluteFill>
  );
};

/** Flaixos curts: encesa de píxels i aterratge */
const Flashes: React.FC<LayerProps> = ({t, C}) => {
  const pix = 0.25 * decay(t, C.pixels, 6);
  const land = 0.22 * decay(t, C.landing, 8);
  return (
    <>
      {pix > 0.002 ? <AbsoluteFill style={{background: COLORS.cyan, opacity: pix, pointerEvents: "none"}} /> : null}
      {land > 0.002 ? <AbsoluteFill style={{background: COLORS.amber, opacity: land, pointerEvents: "none"}} /> : null}
    </>
  );
};

// ─── HUD superior (Y=120) ───────────────────────────────────────────────────
type HudState = {label: string; color: string; blink?: boolean};

const hudStatus = (t: number, C: Cues): HudState => {
  if (t >= C.gira) {
    return t < C.gira + 0.5
      ? {label: "ORIENTATION: ROTATING", color: COLORS.amber, blink: true}
      : {label: "ORIENTATION: PORTRAIT", color: COLORS.cyan};
  }
  if (t >= C.targeta) return {label: "GPU: PARALLEL_MATMUL", color: COLORS.cyan};
  if (t >= C.trampa) return {label: "MODE: MATRIX_GPU_ACCEL", color: COLORS.cyan};
  if (t >= C.processador) return {label: "MODE: BRUTE_FORCE", color: COLORS.amber, blink: t >= C.congelada};
  if (t >= C.tombes + 0.9) return {label: "ORIENTATION: LANDSCAPE", color: COLORS.cyan};
  if (t >= C.tombes) return {label: "ORIENTATION: ROTATING", color: COLORS.amber, blink: true};
  return {label: "ORIENTATION: PORTRAIT", color: COLORS.cyan};
};

const opsLine = (t: number, C: Cues): {text: string; color: string} => {
  if (t < C.pixels || t >= C.cadaVegada) return {text: "SCREEN 1080×1920 · 60 FPS", color: COLORS.muted};
  if (t < C.processador) {
    const n = SCREEN_PIXELS * ramp(t, C.pixels, C.pixels + 0.6, easeOutCubic);
    return {text: `PIXELS: ${fmtInt(n)}`, color: COLORS.cyan};
  }
  if (t < C.cadaPunt) return {text: "CPU: SEQUENTIAL · 1 PIXEL / STEP", color: COLORS.amber};
  if (t < C.congelada) {
    return {text: `OPS: ${fmtInt(bruteIndex(t, C) + 1)} / ${fmtInt(SCREEN_PIXELS)}`, color: COLORS.amber};
  }
  if (t < C.trampa) return {text: "124,416,000 OPS/SEC", color: CORAL};
  if (t < C.pixel1) return {text: `1 MATMUL × ${fmtInt(SCREEN_PIXELS)} PX`, color: COLORS.cyan};
  if (t < C.multipliques) return {text: "TEST PIXEL  P = (3, 2)", color: COLORS.cyan};
  if (t < C.landing) return {text: "OPS: 4 MUL + 2 ADD", color: COLORS.violet};
  if (t < C.targeta) return {text: "P' = (−2, 3)", color: COLORS.amber};
  return {text: `${fmtInt(SCREEN_PIXELS)} PX × 1 MATRIX · PARALLEL`, color: COLORS.cyan};
};

const batteryLevel = (t: number, C: Cues): number => {
  if (t < C.bateria) return 100;
  if (t < C.bateria + 0.3) return mix(100, 1, ramp(t, C.bateria, C.bateria + 0.3, easeInCubic));
  if (t < C.trampa) return 1;
  return mix(1, 100, ramp(t, C.trampa, C.trampa + 1, easeOutCubic));
};

const Hud: React.FC<LayerProps> = ({frame, t, C}) => {
  const status = hudStatus(t, C);
  const blinkOn = !status.blink || Math.floor(frame / 8) % 2 === 0;
  const ops = opsLine(t, C);
  const level = batteryLevel(t, C);
  const low = level < 20;
  const batColor = low ? CORAL : COLORS.cyan;
  const batOp = low && Math.floor(frame / 10) % 2 === 1 ? 0.25 : 1;

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: HUD_Y,
          left: SAFE.left,
          width: SAFE.width,
          transform: "translateY(-50%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontFamily: HUD_FONT,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <div style={{width: 190, fontSize: 28, color: COLORS.muted, letterSpacing: 1}}>{fmtTime(t)}</div>
        <div
          style={{
            fontSize: 34,
            fontWeight: 700,
            color: status.color,
            opacity: blinkOn ? 1 : 0.35,
            letterSpacing: 1,
            padding: "6px 18px",
            border: `2px solid ${status.color}66`,
            borderRadius: 10,
            background: "rgba(7,9,14,0.75)",
            textShadow: `0 0 18px ${status.color}88`,
            whiteSpace: "nowrap",
          }}
        >
          {status.label}
        </div>
        <div style={{width: 190, display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12, opacity: batOp}}>
          <span style={{fontSize: 26, color: batColor}}>{Math.round(level)}%</span>
          <div
            style={{
              position: "relative",
              width: 70,
              height: 32,
              border: `3px solid ${batColor}`,
              borderRadius: 6,
              boxSizing: "border-box",
              padding: 3,
            }}
          >
            <div
              style={{
                width: `${level}%`,
                height: "100%",
                background: batColor,
                borderRadius: 2,
                boxShadow: `0 0 10px ${batColor}`,
              }}
            />
            <div
              style={{position: "absolute", right: -9, top: 8, width: 6, height: 10, background: batColor, borderRadius: 2}}
            />
          </div>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: HUD_Y + 62,
          left: SAFE.left,
          width: SAFE.width,
          textAlign: "center",
          fontFamily: HUD_FONT,
          fontVariantNumeric: "tabular-nums",
          fontSize: 28,
          letterSpacing: 2,
          color: ops.color,
          textShadow: `0 0 14px ${ops.color}66`,
          whiteSpace: "nowrap",
        }}
      >
        {ops.text}
      </div>
    </>
  );
};

// ─── Composició principal ───────────────────────────────────────────────────
export const MathReel: React.FC<MathReelProps> = ({timestamps, voiceFile}) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames, width, height} = useVideoConfig();
  const t = frame / fps;
  const end = durationInFrames / fps;

  const C = useMemo(() => buildCues(timestamps.words), [timestamps.words]);
  const subtitleWords = useMemo(() => cleanSubtitleWords(timestamps.words), [timestamps.words]);
  const sfx = useMemo(() => buildSfx(C, fps), [C, fps]);
  const layer: LayerProps = {frame, fps, t, C};

  return (
    <AbsoluteFill style={{backgroundColor: COLORS.bg, overflow: "hidden"}}>
      <Background />
      <CartesianBackdrop />

      {/* Capa 2D sota el 3D: quadrícula violeta, punt i claudàtors */}
      <GridLayer {...layer} />
      <MatrixBrackets {...layer} />

      {/* Escena 3D: mòbil, píxels, CPU */}
      <AbsoluteFill style={{filter: "drop-shadow(0 0 14px rgba(0,245,212,0.35))"}}>
        <ThreeCanvas width={width} height={height} camera={{position: [0, 0, CAM_Z], fov: CAM_FOV}}>
          <Stage3D {...layer} end={end} />
        </ThreeCanvas>
      </AbsoluteFill>

      {/* Efectes i fórmules */}
      <GlitchBars {...layer} />
      <FreezeTint {...layer} />
      <Shockwave {...layer} />
      <Flashes {...layer} />
      <Formulas {...layer} />
      <OverloadWarning {...layer} />

      {/* HUD i subtítols */}
      <Hud {...layer} />
      <KaraokeSubtitles words={subtitleWords} />

      {/* Àudio */}
      {voiceFile ? <Html5Audio src={staticFile(voiceFile)} /> : null}
      <Sfx cues={sfx.main} volume={0.85} />
      <Sfx cues={sfx.soft} volume={0.45} />
      <Sfx cues={sfx.clicks} volume={0.3} />
      <Sequence
        from={Math.max(0, Math.round((end - 0.4) * fps))}
        durationInFrames={Math.round(0.4 * fps)}
        layout="none"
        name="loop-whoosh"
      >
        <Html5Audio
          src={staticFile("sfx/whoosh.wav")}
          volume={(f) => interpolate(f, [0, 18], [0.15, 0.9], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})}
        />
      </Sequence>
    </AbsoluteFill>
  );
};
