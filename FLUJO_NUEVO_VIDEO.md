# Flujo de trabajo para un vídeo nuevo (a nivel de prompting)

Guía de los mensajes que escribes tú y de lo que hace el agente en cada paso.
Solo necesitas **3 mensajes**: el resto lo ejecuta el agente.

> Archivos de referencia: `AGENTS.md` (fuente de verdad), `COMO-REHACERLO.md` (guía operativa) y `guions/REGLES_GUIO_VIRAL.md` (reglas de guion).

---

## Resumen ultra-corto

| Tú escribes | El agente hace | Resultado |
|---|---|---|
| `Nuevo vídeo sobre [tema]` | Lee reglas + escribe guion y storyboard | `guio_actual.md` + `storyboard.json` |
| `Audio listo` | Limpia, transcribe e **imprime la transcripción, y para** | `veu.wav` + `timestamps.json` |
| *(devuelves la transcripción corregida)* | Re-alinea y actualiza timestamps/guion/storyboard | Todo coincide con lo que dijiste |
| `Programa Reel-{NOM}` (sesión nueva) | Registra composición y programa el TSX | `src/Reel-{NOM}.tsx` |
| `Entrega Reel-{NOM}` | Preview, render dual, mezcla y QC | `out/Reel-{NOM}-FINAL.mp4` |

---

## 1) Disparador: `Nuevo vídeo sobre [tema]`

El agente, sin más preguntas:

1. Lee **obligatoriamente** `guions/REGLES_GUIO_VIRAL.md`.
2. Sobrescribe `guions/guio_actual.md`:
   - Hook cotidiano con estructura **PERÒ / PER TANT**.
   - `[VISUAL]` con **personaje, expresión y escenario** (estética v2): escenas "story" a pantalla completa (`backdrop` + personajes grandes) y escenas "math" (negro neón + simulación).
   - `[SFX]` sobre la palabra clave.
   - `[COMPROBAR]` en cualquier dato, cifra o fuente dudosa.
3. Sobrescribe `guions/storyboard.json`:
   - Escenas con `id`, `start`, `duration`, `voice` (texto exacto de `**VEU:**`), `sfx` (`{keyword, file}`).
   - **Estética v2**: `"version": 2` en el storyboard, y por escena `look` (`"story"`|`"math"`), `backdrop`, `characters` (`kind`, `framing`, `expressions`, `states`, `role`), `props` y, si hay, `cabra` (`rol`, `gestures`, `expressions`). Nombres exactos del catálogo `src/lib/v2/catalog.ts`.
   - **Propuesta de mascota**: `"mascota": {"apareix": true|false, "rol": "narradora"|"explica"|"hook"|"cta"|"cap", "nota": "..."}`.
   - Si un recurso no existe en el kit, decláralo en `"nous"` (`assets:check` lo detectará).
4. Ejecuta `npm run validate:storyboard` y **se detiene** para que grabes.

**Decisiones que el agente propone en este paso (contra `catalog.ts`):**
- Si sale la cabra, en qué rol (`narradora`/`explica`/`hook`/`cta`/`cap`) y en qué bloques.
- Qué personajes/escenarios/props/expresiones/estados usar de las listas del catálogo.
- Qué SFX usar de los 7 disponibles: `pop`, `whoosh`, `click`, `impact`, `alert`, `keyboard`, `swipe`.

---

## 2) Grabas la voz y escribes: `Audio listo`

Deja la voz en `public/audio/veu.mp3` (o `veu.wav`). El agente ejecuta:

```bash
source /Users/team/Damia/.venv/bin/activate
python scripts/eliminar_silencis.py
python scripts/transcribe.py
npm run validate:storyboard
npm run validate:alignment
```

**Punto clave:** el agente **imprime la transcripción completa y se detiene**.

---

## 2b) Tú devuelves la transcripción corregida (texto plano)

Como es catalán, Whisper suele fallar y a veces dices algo distinto del guion.
Devuelve el texto corregido y el agente ejecuta:

```bash
python scripts/apply_transcript.py --corrected public/audio/transcripcio_corregida.txt
npm run validate:storyboard
npm run validate:alignment      # la exactitud debe subir
npm run timing                  # opcional: src/generated/timing.json
```

`apply_transcript.py` re-alinea las palabras corregidas con los tiempos de Whisper (las nuevas se interpolan) y **sobreescribe**:

- `public/audio/timestamps.json` → palabras corregidas + tiempos reales.
- `guions/storyboard.json` → campo `voice` de cada escena.
- `guions/guio_actual.md` → líneas `**VEU:**`.

> **Regla de oro:** siempre mandan tus palabras corregidas.
> Si al corregir desaparece una keyword de SFX, se ajusta ese `keyword` en el storyboard y el `[SFX]` del guion.

---

## 3) Sesión nueva (`/new`) para programar

Tú escribes: `Programa Reel-{NOM} con el guion y timestamps actuales`.

El agente, **sin renderizar**:

1. Registra `Reel-{NOM}` en `src/Root.tsx`.
2. Crea `src/Reel-{NOM}.tsx` en 2 pasos:
   - Write: imports, `KEY_SPEC`, `KEYWORDS`, `buildSfx`, bloques 1-3 + marcador (bloques "story" dentro de `StoryScene`, "math" dentro de `MathScene`).
   - Edit: bloques 4-5 (Bloc 5 = `CabraCTA` según el guion) y el componente final con `useReel` + `ReelStageV2`.
3. Importa de `./lib/reelKit` (que re-exporta el kit v2) y de `./lib/v2/*`. Componentes v2 según el guion:
   - `StoryScene` / `MathScene` (escenas a pantalla completa / simulación neón).
   - `Character` (arquetipos, expresiones, estados, lip-sync) y `Cabra` / `CabraExplica` / `CabraCTA`.
   - `Captions` (subtítulos v2 arriba sin barra) + `BigStatement` (frase clave abajo).
   - Recursos opcionales: `WorldCamera` / `CameraDirector`, `SceneBridge`, `Odometer`, `ChatThread`, `NotificationStack`, `Cursor`, `StatsPanel`, `Icon` (lucide).
   - **Legacy (NO usar en vídeos nuevos):** `ReelStage` (→ `ReelStageV2`), `Avatar2D` (→ `Character`), `Mascota` y `CabraMallorquina` (→ `Cabra`), `SfxTrack` (→ `SfxTrackV2`).
4. Verifica con una sola `npx tsc --noEmit`.

---

## 4) Entrega

```bash
scripts/preview.sh Reel-{NOM} 0-479
scripts/deliver.sh Reel-{NOM} Reel-{NOM}
npm run qc -- --video out/Reel-{NOM}-FINAL.mp4 --stills
```

Genera:

- `out/Reel-{NOM}-FINAL.mp4` (con subtítulos + música).
- `out/Reel-{NOM}-sin-subs-FINAL.mp4` (sin subtítulos + música).
- `out/Reel-{NOM}-qc.json` y capturas en `out/qc-stills/`.

---

## Comandos rápidos

```bash
# Fase 1
npm run validate:storyboard

# Fase 2
python scripts/eliminar_silencis.py
python scripts/transcribe.py
python scripts/apply_transcript.py --corrected public/audio/transcripcio_corregida.txt
npm run validate:storyboard
npm run validate:alignment
npm run timing

# Fase 3 + entrega
npx tsc --noEmit
scripts/preview.sh Reel-{NOM} 0-479
scripts/deliver.sh Reel-{NOM} Reel-{NOM}
npm run qc -- --video out/Reel-{NOM}-FINAL.mp4 --stills
```

---

## Notas

- **Mascota (cabra)**: recurso opcional. Puede ser narradora de la parte matemática (`CabraExplica`), hook/CTA (`CabraCTA`) o no aparecer. El agente la propone en `mascota` y `scene.cabra`; no se impone.
- **Estética v2**: las escenas "story" cubren toda la pantalla (escenario + personajes grandes que parecen hablar). Las escenas "math" son negro neón. Los SFX son suaves (`public/sfx/soft/`) con ducking bajo tu voz.
- **`[COMPROBAR]`**: marca datos dudosos; el usuario los revisa antes de grabar.
- **Voz**: la tuya es la marca. TTS (ElevenLabs) queda opcional y no activo.
- **No renderizar durante la generación**: solo `npx tsc --noEmit` en Fase 3.
- **Vídeos antiguos**: no se editan; cada vídeo nuevo tiene su propio `src/Reel-{NOM}.tsx`.
