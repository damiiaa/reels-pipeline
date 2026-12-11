# Cómo rehacer un Reel

Esta guía describe el flujo para un **vídeo nuevo**. No se editan los `src/Reel-*.tsx` de vídeos anteriores.

> Vista rápida a nivel de prompting (los mensajes que escribes tú y qué hace el agente en cada paso): [`FLUJO_NUEVO_VIDEO.md`](./FLUJO_NUEVO_VIDEO.md).

## 1. Guion y storyboard

1. Pide: `Nuevo vídeo sobre [tema]`.
2. El agente lee `guions/REGLES_GUIO_VIRAL.md` y sobrescribe:
   - `guions/guio_actual.md` (guion).
   - `guions/storyboard.json` (plan visual, voces y SFX).
3. Valida el storyboard antes de grabar:
   ```bash
   npm run validate:storyboard
   ```

`guions/guio_actual.md` y `guions/storyboard.json` son artefactos del vídeo actual: se sobrescriben en cada vídeo nuevo. El layout no se copia de guiones anteriores; vive en `src/lib/safe.ts`.

## 2. Grabar, limpiar y transcribir

Graba la voz y guárdala en `public/audio/veu.mp3` o `public/audio/veu.wav`.

```bash
/Users/team/Damia/.venv/bin/python scripts/eliminar_silencis.py
/Users/team/Damia/.venv/bin/python scripts/transcribe.py
```

El agente imprime la transcripción y se detiene. Como es catalán, suele fallar: devuélvele la **transcripción corregida** (texto plano). Se guarda en `public/audio/transcripcio_corregida.txt` y se aplica:

```bash
/Users/team/Damia/.venv/bin/python scripts/apply_transcript.py --corrected public/audio/transcripcio_corregida.txt

npm run validate:storyboard
npm run validate:alignment
npm run timing
```

- `eliminar_silencis.py` busca `veu.mp3`, `veu.wav` o `veu.m4a` y genera `public/audio/veu.wav`. Si la entrada ya es `veu.wav`, la sustituye por la versión limpia.
- `transcribe.py` prefiere WAV y escribe `public/audio/timestamps.json` con la ruta de audio usada.
- `apply_transcript.py` re-alinea las palabras corregidas con los tiempos de Whisper y actualiza `timestamps.json`, `guions/storyboard.json` (campo `voice`) y `guions/guio_actual.md` (`**VEU:**`). **Siempre mandan tus palabras corregidas.**
- Si corrigiendo desaparece una keyword de SFX, ajusta ese `keyword` en el storyboard y el `[SFX]` del guion.
- Si falta el storyboard, `validate:alignment` valida solo la voz y avisa de que los SFX no se comprueban. `validate:storyboard` sí falla: vuelve a Fase 1.

## 3. Crear el vídeo

1. Crea `src/Reel-{NOM}.tsx` nuevo.
2. Registra la composición en `src/Root.tsx`.
3. Deriva `KEY_SPEC`, `KEYWORDS` y `buildSfx` de `guions/guio_actual.md` + `guions/storyboard.json`.
4. Importa siempre `src/lib/reelKit.tsx`; no copies el HUD, subtítulos, SFX engine, CTA ni bucle.
5. Opcional: `npm run timing` genera `src/generated/timing.json` con escenas/SFX ya alineados a la voz.
6. Recursos opcionales del kit (úsalos solo si el guion lo pide): `WorldCamera`/`CameraDirector` (cámara viajera), `SceneBridge` (morph), `Odometer`, `ChatThread`, `NotificationStack`, `Cursor`, `StatsPanel`, `Icon` (lucide) y `Mascota` (cabra mallorquina SVG).

## 4. Preview y entrega

```bash
scripts/preview.sh Reel-{NOM} 0-479
scripts/deliver.sh Reel-{NOM} Reel-{NOM}
```

Genera:

- `out/Reel-{NOM}-FINAL.mp4` (con subtítulos + música).
- `out/Reel-{NOM}-sin-subs-FINAL.mp4` (sin subtítulos + música).
- `out/Reel-{NOM}-qc.json` (control de calidad).

## 5. Música

- `public/music/curious.wav`: hooks y explicación.
- `public/music/tense.wav`: tensión/error.
- `public/music/triumphant.wav`: revelación/CTA.

La mezcla hace ducking con la voz y normaliza a `-14 LUFS` / `-1.5 dBTP`. Para regenerar los loops:

```bash
/Users/team/Damia/.venv/bin/python scripts/generate_music.py
```

## 6. Zonas seguras

- Superior: `220 px`.
- Inferior: `420 px`.
- Subtítulos: `1280-1480 px` (o `240-440 px` con `captionPosition: "top"`, que oculta el HUD).
- Lados: `60 px`.

Para revisarlas, pon `safeOverlay: true` en `DEFAULT_PROPS` de `src/Root.tsx` y mira el preview. No lo dejes activo en el render final.

## 7. QC

```bash
node scripts/qc.mjs --video out/Reel-{NOM}-FINAL.mp4 --out out/Reel-{NOM}-qc.json --stills
```

Comprueba resolución, fps, duración vs. última palabra, negros puros, silencios, loudness, SFX y que cada clave del storyboard caiga en una palabra real de la voz. `--stills` extrae capturas (con ffmpeg) en los momentos de las claves a `out/qc-stills/`.

## 8. Artefactos por vídeo

| Archivo | Ciclo de vida |
|---|---|
| `guions/guio_actual.md` | Se sobrescribe en Fase 1 |
| `guions/storyboard.json` | Se sobrescribe en Fase 1; obligatorio |
| `public/audio/veu.wav` / `veu.mp3` | Se reemplaza al grabar |
| `public/audio/timestamps.json` | Se regenera con `transcribe.py` |
| `src/Reel-{NOM}.tsx` | Nuevo por vídeo; no editar los antiguos |
| `out/*` | Entregables del render |
