/**
 * Escenaris a PANTALLA COMPLETA (1080×1920) per a les escenes "story": colors vius, profunditat
 * en capes (paral·latge) i vida ambiental (finestres que s'encenen, núvols, onades, vapor, pols).
 * SVG procedimental, determinista en `t`. Afegir-ne un: id a `BACKDROP_KINDS` + entrada a `BACKDROPS`.
 */
import React, {useId} from "react";
import {AbsoluteFill} from "remotion";
import type {BackdropKind} from "./catalog";
import {H2, S, W2, clamp2, mixHex, noise1, rnd, shade} from "./style";

type BP = {t: number; px: number; py: number; id: string; tint?: string};
const M = 140; // marge per al paral·latge

// ───────────── helpers ─────────────
const LG: React.FC<{id: string; stops: Array<[number, string]>; x2?: number; y2?: number}> = ({id, stops, x2 = 0, y2 = 1}) => (
  <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
    {stops.map(([o, col], i) => <stop key={i} offset={o} stopColor={col} />)}
  </linearGradient>
);
const RG: React.FC<{id: string; stops: Array<[number, string, number?]>}> = ({id, stops}) => (
  <radialGradient id={id} cx="0.5" cy="0.5" r="0.5">
    {stops.map(([o, col, op], i) => <stop key={i} offset={o} stopColor={col} stopOpacity={op ?? 1} />)}
  </radialGradient>
);
const Layer: React.FC<{p: BP; depth: number; children: React.ReactNode}> = ({p, depth, children}) => (
  <g transform={`translate(${p.px * depth} ${p.py * depth})`}>{children}</g>
);
const Full: React.FC<{fill: string}> = ({fill}) => <rect x={-M} y={-M} width={W2 + 2 * M} height={H2 + 2 * M} fill={fill} />;

const Stars: React.FC<{t: number; n: number; seed: string; y0?: number; y1?: number; size?: number}> = ({t, n, seed, y0 = -M, y1 = H2 * 0.6, size = 3}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const x = rnd(`${seed}x${i}`) * (W2 + 2 * M) - M;
      const y = y0 + rnd(`${seed}y${i}`) * (y1 - y0);
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (0.6 + rnd(`${seed}s${i}`) * 1.8) + i));
      return <circle key={i} cx={x} cy={y} r={size * (0.4 + rnd(`${seed}r${i}`))} fill="#FFFFFF" opacity={tw * 0.9} />;
    })}
  </g>
);

const Cloud: React.FC<{x: number; y: number; s: number; color?: string; op?: number}> = ({x, y, s, color = "#FFFFFF", op = 0.95}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
    <ellipse cx={0} cy={20} rx={150} ry={46} fill={shade(color, 0.08)} />
    <circle cx={-70} cy={0} r={58} fill={color} />
    <circle cx={0} cy={-30} r={78} fill={color} />
    <circle cx={78} cy={0} r={60} fill={color} />
    <ellipse cx={0} cy={22} rx={146} ry={40} fill={color} />
  </g>
);
const Clouds: React.FC<{t: number; n: number; seed: string; y0: number; y1: number; speed?: number; color?: string; s?: number}> = ({t, n, seed, y0, y1, speed = 14, color, s = 1}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const span = W2 + 700;
      const x = ((rnd(`${seed}cx${i}`) * span + t * speed * (0.6 + rnd(`${seed}v${i}`))) % span) - 350;
      return <Cloud key={i} x={x} y={y0 + rnd(`${seed}cy${i}`) * (y1 - y0)} s={s * (0.6 + rnd(`${seed}cs${i}`) * 0.8)} color={color} op={0.75 + 0.25 * rnd(`${seed}o${i}`)} />;
    })}
  </g>
);

/** Fila d'edificis amb finestres que s'encenen/apaguen. */
const Buildings: React.FC<{t: number; seed: string; base: number; minH: number; maxH: number; color: string; lit: string; dark: string; litProb?: number; w?: [number, number]}> = ({
  t, seed, base, minH, maxH, color, lit, dark, litProb = 0.45, w = [130, 230],
}) => {
  const out: React.ReactNode[] = [];
  let x = -M;
  let i = 0;
  while (x < W2 + M) {
    const bw = w[0] + rnd(`${seed}w${i}`) * (w[1] - w[0]);
    const bh = minH + rnd(`${seed}h${i}`) * (maxH - minH);
    const top = base - bh;
    const cols = Math.max(2, Math.floor(bw / 52));
    const rows = Math.floor(bh / 70);
    const win: React.ReactNode[] = [];
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        const key = `${seed}${i}:${r}:${q}`;
        const phase = Math.floor(t / (2.5 + rnd(`${key}p`) * 5) + rnd(`${key}o`) * 10);
        const on = rnd(`${key}:${phase}`) < litProb;
        win.push(<rect key={`${r}-${q}`} x={x + 16 + q * ((bw - 32) / cols)} y={top + 26 + r * 70} width={(bw - 32) / cols - 16} height={34} fill={on ? lit : dark} opacity={on ? 0.95 : 0.6} />);
      }
    }
    out.push(
      <g key={i}>
        <rect x={x} y={top} width={bw} height={bh + M} fill={color} />
        <rect x={x + bw - 16} y={top} width={16} height={bh + M} fill="#000000" opacity={0.12} />
        {win}
      </g>,
    );
    x += bw + 6;
    i++;
  }
  return <g>{out}</g>;
};

const Planks: React.FC<{y: number; color: string; n?: number}> = ({y, color, n = 9}) => (
  <g>
    <rect x={-M} y={y} width={W2 + 2 * M} height={H2 - y + M} fill={color} />
    {Array.from({length: n}, (_, i) => {
      const x = -M + ((W2 + 2 * M) / n) * i;
      return <path key={i} d={`M ${W2 / 2 + (x - W2 / 2) * 0.35} ${y} L ${x - 60} ${H2 + M}`} stroke={shade(color, 0.22)} strokeWidth={4} />;
    })}
    <rect x={-M} y={y} width={W2 + 2 * M} height={10} fill={shade(color, 0.3)} />
  </g>
);

const Motes: React.FC<{t: number; n: number; seed: string; color?: string}> = ({t, n, seed, color = "#FFE6B0"}) => (
  <g>
    {Array.from({length: n}, (_, i) => {
      const x = rnd(`${seed}mx${i}`) * W2 + noise1(t * 0.3 + i, i) * 40;
      const y = (rnd(`${seed}my${i}`) * H2 - t * 12 * (0.5 + rnd(`${seed}mv${i}`)) + H2 * 4) % H2;
      return <circle key={i} cx={x} cy={y} r={2 + rnd(`${seed}ms${i}`) * 3} fill={color} opacity={0.25 + 0.35 * Math.abs(Math.sin(t + i))} />;
    })}
  </g>
);

const Waves: React.FC<{t: number; y: number; color: string; amp?: number; speed?: number; k?: number; fill?: boolean; op?: number}> = ({t, y, color, amp = 12, speed = 1.4, k = 0.012, fill = true, op = 1}) => {
  const pts: string[] = [];
  for (let x = -M; x <= W2 + M; x += 20) pts.push(`${x},${y + Math.sin(x * k + t * speed) * amp + Math.sin(x * k * 2.3 - t * speed * 1.3) * amp * 0.4}`);
  return fill ? <polygon points={`${-M},${H2 + M} ${pts.join(" ")} ${W2 + M},${H2 + M}`} fill={color} opacity={op} /> : <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={5} opacity={op} strokeLinecap="round" />;
};

const Shelf: React.FC<{x: number; y: number; w: number; seed: string}> = ({x, y, w, seed}) => {
  const books: React.ReactNode[] = [];
  let bx = x + 10;
  let i = 0;
  const cols = [S.cloth.red, S.cloth.yellow, S.cloth.navy, S.cloth.green, S.cloth.purple, S.cloth.orange];
  while (bx < x + w - 50) {
    const bw = 34 + rnd(`${seed}b${i}`) * 26;
    const bh = 90 + rnd(`${seed}h${i}`) * 50;
    books.push(<rect key={i} x={bx} y={y - bh} width={bw} height={bh} rx={4} fill={cols[Math.floor(rnd(`${seed}c${i}`) * cols.length)]} stroke={S.ink} strokeWidth={3} />);
    bx += bw + 6;
    i++;
  }
  return (
    <g>
      {books}
      <rect x={x} y={y} width={w} height={18} fill="#5A3A22" stroke={S.ink} strokeWidth={3} />
    </g>
  );
};

const Plant: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-50, -20, 10, 40, 65].map((a, i) => (
      <path key={i} transform={`rotate(${a + Math.sin(t * 1.2 + i) * 3})`} d="M 0 0 C -30 -80 -10 -160 0 -190 C 10 -160 30 -80 0 0 Z" fill={i % 2 ? S.cloth.green : shade(S.cloth.green, 0.2)} stroke={S.ink} strokeWidth={3} />
    ))}
    <path d="M -60 0 L 60 0 L 44 110 L -44 110 Z" fill={S.cloth.orange} stroke={S.ink} strokeWidth={4} />
  </g>
);

const WallClock: React.FC<{x: number; y: number; r: number; t: number}> = ({x, y, r, t}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill="#FFFFFF" stroke={S.ink} strokeWidth={8} />
    <path d={`M 0 0 L ${Math.sin(t * 0.1) * r * 0.5} ${-Math.cos(t * 0.1) * r * 0.5}`} stroke={S.ink} strokeWidth={8} strokeLinecap="round" />
    <path d={`M 0 0 L ${Math.sin(t * 1.2) * r * 0.8} ${-Math.cos(t * 1.2) * r * 0.8}`} stroke={S.cloth.red} strokeWidth={4} strokeLinecap="round" />
  </g>
);

// ───────────── escenaris ─────────────
const RoomNight: React.FC<BP> = (p) => (
  <g>
    <defs>
      <LG id={`${p.id}w`} stops={[[0, "#33241B"], [1, "#160F0B"]]} />
      <LG id={`${p.id}s`} stops={[[0, "#0E1838"], [1, "#1F2C5A"]]} />
      <RG id={`${p.id}l`} stops={[[0, "#FFB25A", 0.55], [1, "#FFB25A", 0]]} />
    </defs>
    <Full fill={`url(#${p.id}w)`} />
    <Layer p={p} depth={0.35}>
      <rect x={-20} y={380} width={380} height={560} fill={`url(#${p.id}s)`} stroke="#3B2A1E" strokeWidth={22} />
      <Buildings t={p.t} seed="rn" base={940} minH={180} maxH={420} color="#16213F" lit="#F2C46B" dark="#1E2A4D" litProb={0.5} w={[70, 120]} />
      <rect x={-20} y={940} width={420} height={1100} fill={`url(#${p.id}w)`} />
      <path d="M 170 380 L 170 940 M -20 660 L 360 660" stroke="#3B2A1E" strokeWidth={16} />
      <rect x={-40} y={930} width={440} height={30} fill="#3B2A1E" />
      <Shelf x={690} y={600} w={430} seed="rn" />
      <rect x={720} y={760} width={150} height={190} fill="#E0474C" opacity={0.85} stroke={S.ink} strokeWidth={4} />
      <circle cx={795} cy={835} r={44} fill="#F5C542" />
    </Layer>
    <ellipse cx={540} cy={1080} rx={620} ry={700} fill={`url(#${p.id}l)`} />
    <Motes t={p.t} n={28} seed="rn" />
  </g>
);

const CityNight: React.FC<BP> = (p) => (
  <g>
    <defs><LG id={`${p.id}s`} stops={[[0, "#251E45"], [0.55, "#4A3768"], [1, "#7A4E7A"]]} /></defs>
    <Full fill={`url(#${p.id}s)`} />
    <Stars t={p.t} n={40} seed="cn" y1={700} />
    <Layer p={p} depth={0.2}><Buildings t={p.t} seed="cnf" base={1320} minH={420} maxH={820} color="#3A2F62" lit="#E9B872" dark="#43386E" litProb={0.35} /></Layer>
    <Layer p={p} depth={0.45}><Buildings t={p.t} seed="cnn" base={1360} minH={300} maxH={760} color="#2A2752" lit="#F2C27B" dark="#332F60" litProb={0.5} w={[180, 280]} /></Layer>
    <Layer p={p} depth={0.8}><Planks y={1300} color="#4A3328" /></Layer>
  </g>
);

const CityDay: React.FC<BP> = (p) => (
  <g>
    <defs><LG id={`${p.id}s`} stops={[[0, "#3D8BFD"], [1, "#BFE3FF"]]} /></defs>
    <Full fill={`url(#${p.id}s)`} />
    <circle cx={820} cy={420} r={90} fill="#FFD95A" opacity={0.95} />
    <Clouds t={p.t} n={4} seed="cd" y0={250} y1={700} />
    <Layer p={p} depth={0.25}><Buildings t={p.t} seed="cdf" base={1340} minH={420} maxH={760} color="#9DB7D5" lit="#E8F4FF" dark="#7F9CBE" litProb={0.3} /></Layer>
    <Layer p={p} depth={0.5}><Buildings t={p.t} seed="cdn" base={1380} minH={260} maxH={620} color="#5E7FA8" lit="#CFE8FF" dark="#4D6D96" litProb={0.4} w={[180, 280]} /></Layer>
    <Layer p={p} depth={0.8}>
      <rect x={-M} y={1370} width={W2 + 2 * M} height={700} fill="#8C9099" />
      <rect x={-M} y={1370} width={W2 + 2 * M} height={20} fill="#B7BBC3" />
    </Layer>
  </g>
);

const Office: React.FC<BP> = (p) => (
  <g>
    <Full fill="#DCE3EC" />
    <Layer p={p} depth={0.3}>
      <rect x={90} y={360} width={900} height={620} fill="#9CCBF5" stroke="#5B6573" strokeWidth={18} />
      <g clipPath={`url(#${p.id}c)`}>
        <defs><clipPath id={`${p.id}c`}><rect x={90} y={360} width={900} height={620} /></clipPath></defs>
        <Clouds t={p.t} n={2} seed="of" y0={420} y1={560} s={0.6} />
        <Buildings t={p.t} seed="of" base={980} minH={150} maxH={420} color="#7E9BBF" lit="#E6F2FF" dark="#6D89AD" litProb={0.3} w={[80, 140]} />
      </g>
      <path d="M 540 360 L 540 980" stroke="#5B6573" strokeWidth={14} />
      <WallClock x={860} y={1080} r={70} t={p.t} />
      <Plant x={120} y={1250} s={1.1} t={p.t} />
    </Layer>
    <Layer p={p} depth={0.6}><rect x={-M} y={1300} width={W2 + 2 * M} height={800} fill="#A6AEBA" /></Layer>
  </g>
);

const Classroom: React.FC<BP> = (p) => (
  <g>
    <Full fill="#EDE3C6" />
    <Layer p={p} depth={0.3}>
      <rect x={-M} y={1100} width={W2 + 2 * M} height={400} fill="#C9B98E" />
      <rect x={70} y={420} width={940} height={560} rx={14} fill="#2F5D4A" stroke="#7A5A3A" strokeWidth={22} />
      <g stroke="#F4F1E6" strokeWidth={6} fill="none" strokeLinecap="round" opacity={0.85}>
        <path d="M 140 540 q 30 -40 60 0 t 60 0" />
        <path d="M 300 520 l 40 40 m 0 -40 l -40 40" />
        <path d="M 380 545 h 50 M 405 520 v 50" />
        <path d="M 140 660 C 240 600 340 760 460 640 S 700 600 900 700" />
        <path d="M 600 520 h 260 M 600 580 h 200" />
      </g>
      <rect x={360} y={980} width={360} height={20} fill="#7A5A3A" />
      <WallClock x={540} y={330} r={52} t={p.t} />
    </Layer>
    <Layer p={p} depth={0.7}><Planks y={1360} color="#9A6B43" /></Layer>
  </g>
);

const Kitchen: React.FC<BP> = (p) => (
  <g>
    <Full fill="#D9EEF2" />
    <Layer p={p} depth={0.3}>
      {Array.from({length: 14}, (_, i) => <path key={`h${i}`} d={`M ${-M} ${300 + i * 70} H ${W2 + M}`} stroke="#B9D7DD" strokeWidth={4} />)}
      {Array.from({length: 18}, (_, i) => <path key={`v${i}`} d={`M ${-M + i * 70} 300 V 1250`} stroke="#B9D7DD" strokeWidth={4} />)}
      <rect x={-M} y={180} width={W2 + 2 * M} height={260} fill="#7A5A3A" stroke={S.ink} strokeWidth={4} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={30 + i * 260} y={200} width={230} height={220} rx={10} fill="#8E6A47" stroke={S.ink} strokeWidth={4} />)}
      <rect x={720} y={600} width={300} height={16} fill="#7A5A3A" />
      {[0, 1, 2].map((i) => <rect key={i} x={740 + i * 90} y={500} width={70} height={100} rx={12} fill={[S.cloth.red, S.cloth.yellow, S.cloth.green][i]} stroke={S.ink} strokeWidth={4} />)}
    </Layer>
    <Layer p={p} depth={0.6}>
      <rect x={-M} y={1240} width={W2 + 2 * M} height={60} fill="#3B3F46" />
      <rect x={-M} y={1300} width={W2 + 2 * M} height={800} fill="#6B4A33" />
    </Layer>
  </g>
);

const Beach: React.FC<BP> = (p) => (
  <g>
    <defs><LG id={`${p.id}s`} stops={[[0, "#4FA9F5"], [1, "#CBEBFF"]]} /></defs>
    <Full fill={`url(#${p.id}s)`} />
    <circle cx={780} cy={460} r={110} fill="#FFD95A" />
    <circle cx={780} cy={460} r={170} fill="#FFD95A" opacity={0.25} />
    <Clouds t={p.t} n={3} seed="be" y0={260} y1={600} />
    <Layer p={p} depth={0.3}>
      <rect x={-M} y={920} width={W2 + 2 * M} height={500} fill="#1E8FD0" />
      <Waves t={p.t} y={1000} color="#3AA9E6" amp={8} />
      <Waves t={p.t * 1.2} y={1120} color="#7CCBF2" amp={10} fill={false} op={0.7} />
    </Layer>
    <Layer p={p} depth={0.6}>
      <path d={`M ${-M} 1260 C 300 1200 700 1300 ${W2 + M} 1230 L ${W2 + M} ${H2 + M} L ${-M} ${H2 + M} Z`} fill="#F2D49B" />
      <Waves t={p.t * 0.8} y={1255} color="#FFFFFF" amp={6} fill={false} op={0.6} k={0.02} />
      <path d="M 120 1500 L 160 1000" stroke={S.ink} strokeWidth={10} />
      <path d="M -20 1060 Q 160 880 340 1060 Z" fill={S.cloth.red} stroke={S.ink} strokeWidth={6} />
      <path d="M 100 1060 Q 160 900 220 1060 Z" fill="#FFFFFF" stroke={S.ink} strokeWidth={4} />
    </Layer>
  </g>
);

const Pool: React.FC<BP> = (p) => (
  <g>
    <Full fill="#2CB5E8" />
    <Layer p={p} depth={0.4}>
      <g opacity={0.45} stroke="#C9F4FF" strokeWidth={6} fill="none">
        {Array.from({length: 12}, (_, i) => {
          const pts: string[] = [];
          for (let x = -M; x <= W2 + M; x += 30) pts.push(`${x},${i * 170 + Math.sin(x * 0.012 + p.t * 1.5 + i) * 30 + Math.sin(x * 0.03 - p.t) * 12}`);
          return <polyline key={i} points={pts.join(" ")} />;
        })}
      </g>
      {Array.from({length: 7}, (_, i) => <path key={i} d={`M ${-M} ${300 + i * 240} H ${W2 + M}`} stroke="#1E8FC0" strokeWidth={3} opacity={0.5} />)}
    </Layer>
    <Layer p={p} depth={0.7}>
      <rect x={-M} y={-M} width={W2 + 2 * M} height={380} fill="#E9EEF1" />
      {Array.from({length: 20}, (_, i) => <rect key={i} x={-M + i * 80} y={170} width={76} height={70} fill={i % 2 ? "#FFFFFF" : "#DCE6EC"} stroke="#AFC0CC" strokeWidth={2} />)}
      <rect x={-M} y={234} width={W2 + 2 * M} height={14} fill="#1E6F99" />
    </Layer>
  </g>
);

const Sea: React.FC<BP> = (p) => (
  <g>
    <defs>
      <LG id={`${p.id}s`} stops={[[0, "#5AA9F0"], [1, "#D9EFFF"]]} />
      <LG id={`${p.id}d`} stops={[[0, "#1D8DD6"], [1, "#062C5A"]]} />
    </defs>
    <Full fill={`url(#${p.id}s)`} />
    <circle cx={720} cy={430} r={90} fill="#F4B24A" />
    <Clouds t={p.t} n={3} seed="se" y0={200} y1={600} />
    <Layer p={p} depth={0.4}>
      <rect x={-M} y={930} width={W2 + 2 * M} height={1200} fill={`url(#${p.id}d)`} />
      <Waves t={p.t} y={930} color="#5FC0F2" amp={9} fill={false} />
      {Array.from({length: 6}, (_, i) => <path key={i} d={`M ${100 + i * 180} 930 L ${20 + i * 180} ${H2 + M} L ${120 + i * 180} ${H2 + M} Z`} fill="#FFFFFF" opacity={0.05} />)}
      {Array.from({length: 70}, (_, i) => {
        const x = rnd(`sx${i}`) * W2;
        const y = 960 + ((rnd(`sy${i}`) * 980 - p.t * 18 * (0.4 + rnd(`sv${i}`)) + 9800) % 980);
        return <rect key={i} x={x} y={y} width={5} height={5} fill="#FFFFFF" opacity={0.6} />;
      })}
      <path d={`M ${-M} 1800 C 200 1700 300 1760 500 1720 C 700 1690 800 1760 ${W2 + M} 1700 L ${W2 + M} ${H2 + M} L ${-M} ${H2 + M} Z`} fill="#5B4A3A" />
    </Layer>
  </g>
);

const Sky: React.FC<BP> = (p) => (
  <g>
    <defs><LG id={`${p.id}s`} stops={[[0, "#2F7FE8"], [1, "#BFE0FF"]]} /></defs>
    <Full fill={`url(#${p.id}s)`} />
    <circle cx={760} cy={520} r={120} fill="#FFE07A" />
    <circle cx={760} cy={520} r={200} fill="#FFE07A" opacity={0.2} />
    <Layer p={p} depth={0.3}><Clouds t={p.t} n={5} seed="sk1" y0={300} y1={1500} s={1.2} /></Layer>
    <Layer p={p} depth={0.6}><Clouds t={p.t} n={3} seed="sk2" y0={900} y1={1700} s={1.6} speed={24} /></Layer>
  </g>
);

const Street: React.FC<BP> = (p) => {
  const cols = ["#E8B36A", "#D9805A", "#F2D7A6", "#B9C98A", "#E59B7C"];
  return (
    <g>
      <defs><LG id={`${p.id}s`} stops={[[0, "#6FB8F5"], [1, "#D6EEFF"]]} /></defs>
      <Full fill={`url(#${p.id}s)`} />
      <Layer p={p} depth={0.4}>
        {Array.from({length: 5}, (_, i) => (
          <g key={i}>
            <rect x={-M + i * 280} y={360 + rnd(`st${i}`) * 200} width={280} height={1100} fill={cols[i]} stroke={S.ink} strokeWidth={4} />
            {[0, 1, 2, 3].map((r) => [0, 1].map((q) => (
              <g key={`${r}${q}`}>
                <rect x={-M + i * 280 + 50 + q * 110} y={460 + rnd(`st${i}`) * 200 + r * 200} width={70} height={120} fill="#2E4A6A" stroke={S.ink} strokeWidth={3} />
                <rect x={-M + i * 280 + 34 + q * 110} y={460 + rnd(`st${i}`) * 200 + r * 200} width={16} height={120} fill={S.cloth.green} />
                <rect x={-M + i * 280 + 120 + q * 110} y={460 + rnd(`st${i}`) * 200 + r * 200} width={16} height={120} fill={S.cloth.green} />
              </g>
            )))}
          </g>
        ))}
      </Layer>
      <Layer p={p} depth={0.7}>
        <rect x={-M} y={1330} width={W2 + 2 * M} height={90} fill="#C9C3B8" />
        <rect x={-M} y={1420} width={W2 + 2 * M} height={700} fill="#4A4E57" />
        {Array.from({length: 8}, (_, i) => <rect key={i} x={-M + i * 200} y={1560} width={110} height={16} fill="#F2F2F2" />)}
        <path d="M 900 1340 L 900 820" stroke="#2C3038" strokeWidth={16} />
        <path d="M 900 830 Q 900 790 840 790" stroke="#2C3038" strokeWidth={12} fill="none" />
        <ellipse cx={830} cy={800} rx={30} ry={14} fill="#FFE59A" />
      </Layer>
    </g>
  );
};

const Lab: React.FC<BP> = (p) => (
  <g>
    <Full fill="#CFE3E6" />
    <Layer p={p} depth={0.3}>
      {[560, 860].map((y, r) => (
        <g key={r}>
          <rect x={-M} y={y} width={W2 + 2 * M} height={16} fill="#6B7C86" />
          {Array.from({length: 9}, (_, i) => {
            const col = [S.cloth.green, S.cloth.purple, S.cloth.orange, S.cloth.sky][(i + r) % 4];
            return (
              <g key={i} transform={`translate(${40 + i * 120} ${y})`}>
                <path d="M -18 -110 L 18 -110 L 18 -70 L 44 0 L -44 0 L -18 -70 Z" fill="#FFFFFF" fillOpacity={0.6} stroke={S.ink} strokeWidth={3} />
                <path d="M -32 -30 L 32 -30 L 44 0 L -44 0 Z" fill={col} />
                <circle cx={Math.sin(p.t * 2 + i) * 10} cy={-20 - ((p.t * 30 + i * 13) % 40)} r={4} fill="#FFFFFF" opacity={0.7} />
              </g>
            );
          })}
        </g>
      ))}
      <rect x={620} y={980} width={380} height={240} rx={14} fill="#1E2A38" stroke={S.ink} strokeWidth={6} />
      <polyline points={Array.from({length: 30}, (_, i) => `${640 + i * 12},${1100 - Math.sin(i * 0.5 + p.t * 2) * 50}`).join(" ")} fill="none" stroke="#00F5D4" strokeWidth={5} />
    </Layer>
    <Layer p={p} depth={0.6}><rect x={-M} y={1300} width={W2 + 2 * M} height={800} fill="#3E4C56" /><rect x={-M} y={1300} width={W2 + 2 * M} height={24} fill="#9FB1BB" /></Layer>
  </g>
);

const Hospital: React.FC<BP> = (p) => {
  const beat = (x: number) => {
    const ph = ((x / 300 + p.t * 0.8) % 1 + 1) % 1;
    return ph > 0.45 && ph < 0.5 ? -90 : ph > 0.5 && ph < 0.55 ? 60 : 0;
  };
  return (
    <g>
      <Full fill="#D6EFE6" />
      <Layer p={p} depth={0.3}>
        <rect x={-M} y={1050} width={W2 + 2 * M} height={20} fill="#9CC9B8" />
        <rect x={600} y={420} width={420} height={300} rx={18} fill="#14202A" stroke={S.ink} strokeWidth={8} />
        <polyline points={Array.from({length: 60}, (_, i) => `${620 + i * 6.5},${580 + beat(i * 6.5)}`).join(" ")} fill="none" stroke="#3CF08A" strokeWidth={5} />
        <text x={640} y={480} fontFamily="JetBrains Mono, monospace" fontSize={40} fill="#3CF08A" fontWeight={700}>♥ 72</text>
        <path d="M 40 300 L 40 1280" stroke="#9AA7B0" strokeWidth={10} />
        {Array.from({length: 6}, (_, i) => <path key={i} d={`M ${40 + i * 60} 320 Q ${70 + i * 60} 800 ${40 + i * 60} 1280`} stroke="#8FD3C1" strokeWidth={50} fill="none" opacity={0.85} />)}
      </Layer>
      <Layer p={p} depth={0.6}><rect x={-M} y={1300} width={W2 + 2 * M} height={800} fill="#B9C7CF" /></Layer>
    </g>
  );
};

const Construction: React.FC<BP> = (p) => (
  <g>
    <defs><LG id={`${p.id}s`} stops={[[0, "#5DA8EE"], [1, "#F5D9A8"]]} /></defs>
    <Full fill={`url(#${p.id}s)`} />
    <Clouds t={p.t} n={3} seed="co" y0={250} y1={600} />
    <Layer p={p} depth={0.25}>
      <path d="M 760 1300 L 760 300 M 800 1300 L 800 300" stroke="#F2B705" strokeWidth={14} />
      {Array.from({length: 20}, (_, i) => <path key={i} d={`M 760 ${300 + i * 50} L 800 ${325 + i * 50}`} stroke="#F2B705" strokeWidth={6} />)}
      <path d="M 200 300 L 1100 300" stroke="#F2B705" strokeWidth={22} />
      <path d={`M ${420 + Math.sin(p.t * 0.5) * 60} 300 L ${420 + Math.sin(p.t * 0.5) * 60} 640`} stroke={S.ink} strokeWidth={4} />
      <rect x={370 + Math.sin(p.t * 0.5) * 60} y={640} width={100} height={60} fill={S.cloth.gray} stroke={S.ink} strokeWidth={4} />
      {Array.from({length: 5}, (_, r) => <path key={r} d={`M 60 ${700 + r * 120} H 560`} stroke="#9A6B43" strokeWidth={12} />)}
      {Array.from({length: 4}, (_, q) => <path key={q} d={`M ${60 + q * 166} 700 V 1300`} stroke="#9A6B43" strokeWidth={12} />)}
    </Layer>
    <Layer p={p} depth={0.6}>
      <rect x={-M} y={1300} width={W2 + 2 * M} height={800} fill="#C9A26B" />
      {[150, 420, 900].map((x, i) => (
        <g key={i} transform={`translate(${x} 1420)`}>
          <path d="M -40 0 L 0 -120 L 40 0 Z" fill={S.cloth.orange} stroke={S.ink} strokeWidth={5} />
          <path d="M -26 -40 L 26 -40 L 18 -70 L -18 -70 Z" fill="#FFFFFF" />
        </g>
      ))}
    </Layer>
  </g>
);

const Mallorca: React.FC<BP> = (p) => (
  <g>
    <defs><LG id={`${p.id}s`} stops={[[0, "#5FAEF0"], [1, "#FFE6C2"]]} /></defs>
    <Full fill={`url(#${p.id}s)`} />
    <circle cx={800} cy={460} r={95} fill="#FFD15A" />
    <Clouds t={p.t} n={3} seed="ma" y0={260} y1={560} s={0.9} />
    <Layer p={p} depth={0.15}><path d={`M ${-M} 900 L 120 640 L 300 760 L 520 520 L 700 720 L 880 600 L ${W2 + M} 760 L ${W2 + M} 1100 L ${-M} 1100 Z`} fill="#8AA3B8" /></Layer>
    <Layer p={p} depth={0.3}><path d={`M ${-M} 1000 L 200 820 L 420 930 L 640 790 L 900 920 L ${W2 + M} 860 L ${W2 + M} 1200 L ${-M} 1200 Z`} fill="#6E8B5E" /></Layer>
    <Layer p={p} depth={0.5}>
      {[1060, 1220, 1380].map((y, r) => (
        <g key={r}>
          <rect x={-M} y={y} width={W2 + 2 * M} height={170} fill={["#8FA866", "#A3B56E", "#B8C27A"][r]} />
          <rect x={-M} y={y + 120} width={W2 + 2 * M} height={60} fill="#B7A488" />
          {Array.from({length: 22}, (_, i) => <rect key={i} x={-M + i * 64 + (r % 2) * 32} y={y + 122 + (i % 2) * 28} width={58} height={26} rx={8} fill={i % 3 ? "#CBB89A" : "#A8957A"} stroke="#7D6C55" strokeWidth={2} />)}
        </g>
      ))}
      {[[150, 1080], [520, 1060], [880, 1090], [330, 1240], [760, 1235]].map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <path d="M 0 0 L -6 -70 M -3 -40 L -40 -80 M -4 -55 L 30 -95" stroke="#5A3D2B" strokeWidth={10} strokeLinecap="round" />
          {Array.from({length: 9}, (_, k) => <circle key={k} cx={-20 + Math.cos(k * 2.1) * 50} cy={-100 + Math.sin(k * 1.7) * 30} r={26} fill={k % 2 ? "#FFFFFF" : "#F7C6D9"} opacity={0.95} />)}
        </g>
      ))}
    </Layer>
  </g>
);

const Space: React.FC<BP> = (p) => (
  <g>
    <defs>
      <RG id={`${p.id}n1`} stops={[[0, "#8B5CF6", 0.55], [1, "#8B5CF6", 0]]} />
      <RG id={`${p.id}n2`} stops={[[0, "#FF2A85", 0.35], [1, "#FF2A85", 0]]} />
    </defs>
    <Full fill="#050816" />
    <ellipse cx={300} cy={600} rx={600} ry={400} fill={`url(#${p.id}n1)`} />
    <ellipse cx={800} cy={1300} rx={500} ry={380} fill={`url(#${p.id}n2)`} />
    <Stars t={p.t} n={160} seed="sp" y1={H2 + M} size={3.5} />
    <Layer p={p} depth={0.4}>
      <circle cx={780} cy={700} r={160} fill="#F28C28" />
      <path d="M 640 640 C 700 610 860 700 920 680" stroke="#FFFFFF" strokeOpacity={0.25} strokeWidth={22} fill="none" />
      <ellipse cx={780} cy={700} rx={290} ry={60} fill="none" stroke="#F5C542" strokeWidth={14} transform="rotate(-18 780 700)" />
    </Layer>
  </g>
);

const Studio: React.FC<BP> = (p) => {
  const tint = p.tint ?? "#6B4CE6";
  return (
    <g>
      <defs>
        <RG id={`${p.id}r`} stops={[[0, mixHex(tint, "#FFFFFF", 0.25)], [0.6, shade(tint, 0.55)], [1, shade(tint, 0.85)]]} />
        <RG id={`${p.id}f`} stops={[[0, "#FFFFFF", 0.28], [1, "#FFFFFF", 0]]} />
      </defs>
      <rect x={-M} y={-M} width={W2 + 2 * M} height={H2 + 2 * M} fill={`url(#${p.id}r)`} />
      <ellipse cx={540} cy={1480} rx={520} ry={90} fill={`url(#${p.id}f)`} />
      <Motes t={p.t} n={18} seed="stu" color="#FFFFFF" />
    </g>
  );
};

const BaseMilitar: React.FC<BP> = (p) => {
  const b1 = -28 + Math.sin(p.t * 0.7) * 26;
  const b2 = 24 + Math.cos(p.t * 0.55) * 24;
  const sweep = (p.t * 90) % 360;
  return (
    <g>
      <defs>
        <LG id={`${p.id}sky`} stops={[[0, "#08101E"], [0.55, "#15253E"], [1, "#25394F"]]} />
        <linearGradient id={`${p.id}beam`} x1="0" y1="1" x2="0" y2="0">
          <stop offset={0} stopColor="#D6F5B8" stopOpacity={0.28} />
          <stop offset={1} stopColor="#D6F5B8" stopOpacity={0} />
        </linearGradient>
        <RG id={`${p.id}rad`} stops={[[0, "#00FF88", 0.32], [1, "#00FF88", 0]]} />
      </defs>
      <Full fill={`url(#${p.id}sky)`} />
      <Stars t={p.t} n={55} seed="bm" y1={900} />
      {/* Reflectors antiaeris creuant el cel */}
      <Layer p={p} depth={0.18}>
        <g transform={`translate(220 1240) rotate(${b1})`}>
          <polygon points="-24,0 24,0 180,-1380 -180,-1380" fill={`url(#${p.id}beam)`} />
        </g>
        <g transform={`translate(880 1260) rotate(${b2})`}>
          <polygon points="-24,0 24,0 160,-1380 -160,-1380" fill={`url(#${p.id}beam)`} />
        </g>
        <Clouds t={p.t} n={4} seed="bmc" y0={220} y1={720} speed={10} color="#2B3D54" s={1.1} />
      </Layer>
      {/* Hangars i torre de control / pantalla de ràdar */}
      <Layer p={p} depth={0.42}>
        {/* Hangar esquerra */}
        <path d="M -80 1280 L -80 1040 Q 170 860 420 1040 L 420 1280 Z" fill="#2A332A" stroke={S.ink} strokeWidth={5} />
        <rect x={40} y={1090} width={260} height={190} fill="#181F1A" stroke={S.ink} strokeWidth={4} />
        <rect x={60} y={1110} width={220} height={46} fill="#F2C26B" opacity={0.45} />
        {/* Hangar dreta */}
        <path d="M 680 1280 L 680 1080 Q 910 920 1160 1080 L 1160 1280 Z" fill="#232B24" stroke={S.ink} strokeWidth={5} />
        {/* Torre de control */}
        <rect x={480} y={960} width={110} height={320} fill="#313B32" stroke={S.ink} strokeWidth={5} />
        <path d="M 455 960 L 615 960 L 600 885 L 470 885 Z" fill="#3B483D" stroke={S.ink} strokeWidth={5} />
        <rect x={482} y={900} width={106} height={42} rx={4} fill="#5CFF9D" opacity={0.55} />
        {/* Pantalla de ràdar verda al fons */}
        <g transform="translate(860 660)">
          <circle r={120} fill="#081C14" stroke="#2D6B4A" strokeWidth={8} opacity={0.85} />
          <circle r={80} fill="none" stroke="#1E5238" strokeWidth={3} opacity={0.7} />
          <circle r={40} fill="none" stroke="#1E5238" strokeWidth={3} opacity={0.7} />
          <path d="M -120 0 L 120 0 M 0 -120 L 0 120" stroke="#1E5238" strokeWidth={3} opacity={0.6} />
          <g transform={`rotate(${sweep})`}>
            <path d="M 0 0 L 0 -116 A 116 116 0 0 1 78 -86 Z" fill={`url(#${p.id}rad)`} />
            <line x1={0} y1={0} x2={0} y2={-116} stroke="#5CFF9D" strokeWidth={4} />
          </g>
          <circle cx={42} cy={-38} r={7} fill="#5CFF9D" opacity={0.4 + 0.6 * Math.abs(Math.sin(p.t * 4))} />
          <circle cx={-56} cy={24} r={6} fill="#5CFF9D" opacity={0.3 + 0.7 * Math.abs(Math.cos(p.t * 3.2))} />
        </g>
      </Layer>
      {/* Pista d'aterratge nocturna */}
      <Layer p={p} depth={0.78}>
        <rect x={-M} y={1270} width={W2 + 2 * M} height={800} fill="#252930" />
        <rect x={-M} y={1270} width={W2 + 2 * M} height={18} fill="#3A404A" />
        {/* Línies discontínues de pista */}
        {Array.from({length: 6}, (_, i) => (
          <rect key={i} x={522} y={1320 + i * 105} width={36} height={58} rx={4} fill="#E6E2C8" opacity={0.7} />
        ))}
        {/* Llums de pista parpellejants */}
        {Array.from({length: 7}, (_, i) => {
          const blink = 0.55 + 0.45 * Math.sin(p.t * 5 + i);
          const lx = 90 + i * 150;
          return (
            <g key={i}>
              <circle cx={lx} cy={1282} r={14} fill="#F59E0B" opacity={0.35 * blink} />
              <circle cx={lx} cy={1282} r={6} fill="#FFE08A" opacity={blink} />
            </g>
          );
        })}
      </Layer>
    </g>
  );
};

const Everglades: React.FC<BP> = (p) => (
  <g>
    <defs>
      <LG id={`${p.id}sky`} stops={[[0, "#5B245A"], [0.42, "#D95D39"], [0.78, "#F59E42"], [1, "#FFE29A"]]} />
      <LG id={`${p.id}wat`} stops={[[0, "#2C6B68"], [0.45, "#19484B"], [1, "#0C272D"]]} />
      <RG id={`${p.id}sun`} stops={[[0, "#FFF6C2", 0.95], [0.45, "#FFB94E", 0.5], [1, "#FFB94E", 0]]} />
    </defs>
    <Full fill={`url(#${p.id}sky)`} />
    {/* Sol de capvespre de Florida */}
    <circle cx={540} cy={760} r={240} fill={`url(#${p.id}sun)`} />
    <circle cx={540} cy={760} r={118} fill="#FFE89C" />
    <Clouds t={p.t} n={4} seed="evc" y0={220} y1={560} speed={12} color="#F7B385" s={1.05} />
    {/* Manglars i xiprers llunyans */}
    <Layer p={p} depth={0.2}>
      <path d={`M ${-M} 980 L 120 880 L 280 940 L 440 870 L 660 930 L 860 850 L ${W2 + M} 940 L ${W2 + M} 1060 L ${-M} 1060 Z`} fill="#27403B" />
      {[120, 320, 820, 970].map((tx, i) => (
        <g key={i} transform={`translate(${tx} 980)`}>
          <path d="M -16 0 L -8 -210 L 8 -210 L 16 0 Z" fill="#1E2F2C" />
          <ellipse cx={0} cy={-220} rx={88 + (i % 2) * 24} ry={46} fill="#1E3631" />
          <ellipse cx={-48} cy={-195} rx={52} ry={30} fill="#25443D" />
          <ellipse cx={52} cy={-198} rx={56} ry={32} fill="#25443D" />
          {/* Molsa espanyola penjant */}
          {[-45, -10, 28].map((mx, j) => (
            <path key={j} d={`M ${mx} -180 Q ${mx + Math.sin(p.t * 1.4 + i + j) * 6} -130 ${mx + 4} -95`} fill="none" stroke="#36574D" strokeWidth={7} strokeLinecap="round" />
          ))}
        </g>
      ))}
    </Layer>
    {/* Aigua dels aiguamolls amb reflex del sol */}
    <Layer p={p} depth={0.45}>
      <rect x={-M} y={960} width={W2 + 2 * M} height={1100} fill={`url(#${p.id}wat)`} />
      {/* Reflex daurat sobre l'aigua */}
      {Array.from({length: 9}, (_, i) => {
        const y = 995 + i * 48;
        const w = 230 - i * 16 + Math.sin(p.t * 2.5 + i) * 22;
        return <rect key={i} x={540 - w / 2} y={y} width={w} height={12} rx={6} fill="#FFCC66" opacity={0.45 - i * 0.035} />;
      })}
      <Waves t={p.t * 1.1} y={1080} color="#4AB8A8" amp={7} fill={false} op={0.45} />
      <Waves t={p.t * 0.85} y={1260} color="#76D6C8" amp={9} fill={false} op={0.35} />
      {/* Fulles de nenúfar */}
      {[[210, 1180, 38], [860, 1220, 44], [320, 1340, 30]].map(([cx, cy, r], i) => (
        <ellipse key={i} cx={cx + Math.sin(p.t + i) * 6} cy={cy} rx={r} ry={r * 0.42} fill="#2F7A54" stroke={S.ink} strokeWidth={3} />
      ))}
    </Layer>
    {/* Canyissars de primer pla i cuques de llum */}
    <Layer p={p} depth={0.78}>
      {Array.from({length: 14}, (_, i) => {
        const side = i < 7 ? -40 + i * 44 : W2 - 260 + (i - 7) * 48;
        const h = 280 + rnd(`evr${i}`) * 260;
        const sway = Math.sin(p.t * 1.8 + i * 0.9) * 18;
        return (
          <g key={i}>
            <path d={`M ${side} ${H2 + 40} Q ${side + sway * 0.5} ${H2 - h * 0.5} ${side + sway} ${H2 - h}`} fill="none" stroke="#183024" strokeWidth={14} strokeLinecap="round" />
            {i % 2 === 0 ? <ellipse cx={side + sway} cy={H2 - h + 38} rx={11} ry={34} fill="#5C3A21" stroke={S.ink} strokeWidth={3} /> : null}
          </g>
        );
      })}
      <Motes t={p.t} n={16} seed="evf" color="#FFE07A" />
    </Layer>
  </g>
);

export const BACKDROPS: Record<BackdropKind, React.FC<BP>> = {
  "room-night": RoomNight, "city-night": CityNight, "city-day": CityDay, office: Office, classroom: Classroom,
  kitchen: Kitchen, beach: Beach, pool: Pool, sea: Sea, sky: Sky, street: Street, lab: Lab, hospital: Hospital,
  construction: Construction, mallorca: Mallorca, space: Space, studio: Studio, "base-militar": BaseMilitar,
  everglades: Everglades,
};

export type Mood = "day" | "night" | "warm" | "tense" | "cold" | "dream";

/**
 * Escenari a pantalla completa. `par` = desplaçament de càmera (px) per al paral·latge; `focus` = desenfocament
 * del fons (px) per destacar el personatge; `mood` = tint global; `tint` = color principal (studio).
 */
export const Backdrop: React.FC<{t: number; kind: BackdropKind; par?: {x: number; y: number}; focus?: number; mood?: Mood; tint?: string; dim?: number}> = ({
  t, kind, par = {x: 0, y: 0}, focus = 0, mood = "day", tint, dim = 0,
}) => {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const Cmp = BACKDROPS[kind];
  const pulse = mood === "tense" ? 0.5 + 0.5 * Math.sin(t * 5) : 0;
  return (
    <AbsoluteFill style={{overflow: "hidden"}}>
      <svg width={W2} height={H2} style={{position: "absolute", inset: 0, filter: focus > 0 ? `blur(${focus}px)` : undefined}}>
        <Cmp t={t} px={par.x} py={par.y} id={id} tint={tint} />
      </svg>
      {mood === "night" ? <AbsoluteFill style={{background: "rgba(16,24,72,0.32)", mixBlendMode: "multiply"}} /> : null}
      {mood === "warm" ? <AbsoluteFill style={{background: "rgba(255,150,60,0.14)", mixBlendMode: "overlay"}} /> : null}
      {mood === "cold" ? <AbsoluteFill style={{background: "rgba(80,160,255,0.16)", mixBlendMode: "overlay"}} /> : null}
      {mood === "dream" ? <AbsoluteFill style={{background: "radial-gradient(circle at 50% 45%, rgba(255,255,255,0.0) 30%, rgba(139,92,246,0.35) 100%)"}} /> : null}
      {mood === "tense" ? <AbsoluteFill style={{background: `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 40%, rgba(220,30,60,${0.25 + 0.2 * pulse}) 100%)`}} /> : null}
      {dim > 0 ? <AbsoluteFill style={{background: `rgba(0,0,0,${clamp2(dim)})`}} /> : null}
    </AbsoluteFill>
  );
};
