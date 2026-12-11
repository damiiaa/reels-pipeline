# AGENTS.md - Studio Automático de Generación de Reels Científicos

## Protocolo Obligatorio de 5 Fases

> Flujo resumido de prompting para un vídeo nuevo (qué escribe el usuario y qué hace el agente en cada paso): [`FLUJO_NUEVO_VIDEO.md`](./FLUJO_NUEVO_VIDEO.md).

### FASE 1: De Tema a Guion Viral + Storyboard

**Comando disparador:** `"Nuevo vídeo sobre [tema]"`

⚠️ **MANDATORY PRE-STEP:** Antes de generar cualquier guion, EJECUTA OBLIGATORIAMENTE el archivo `guions/REGLES_GUIO_VIRAL.md`. No genere ningún contenido hasta haberlo leído completamente.

**Reglas estrictas de FASE 1 (debe cumplirse sin excepción):**
- Está terminantemente prohibido hacer introducciones académicas o didácticas.
- Todo vídeo debe nacer de una curiosidad o situación cotidiana (estilo "El Caballo de Troya" / Jenny Hoyos).
- Usa obligatoriamente la estructura narrativa **PERÒ / PER TANT** (complicación → consecuencia) en cada bloque.
- Sigue el formato exacto del ejemplo Few-Shot de `guions/REGLES_GUIO_VIRAL.md`.
- Els elements `[VISUAL]` del guió han de descriure sempre simulacions matemàtiques, diagrames vectorials, gràfiques dinàmiques, interfícies UI o esquemes físics. PROHIBIT demanar anatomia humana fotorrealista o models 3D externs que no es puguin generar procedimentalment amb SVG/Canvas/Three.js.
- **Estètica v2 (per defecte en vídeos nous):** les escenes "story" cobreixen TOTA la pantalla (no el centre amb marges) amb un escenari a pantalla completa + personatges grans en font. Les escenes "math" són negre neó amb grid tècnic. Els personatges són cartoon plans amb contorn gruixut `#2A1A12`, fan expressions animades i fan lip-sync amb la veu (sembla que parlen).
- **Personatges i cabra disponibles** (es decideixen a la Fase 1, no a la Fase 3): arquetips `CHARACTER_KINDS`, expressions `EXPRESSIONS`, estats `BODY_STATES`, escenaris `BACKDROP_KINDS`, props `PROP_KINDS` i gestos de la cabra `CABRA_GESTURES` — consulta la llista exacta a `src/lib/v2/catalog.ts`.
- **La cabra** pot ser-hi: narradora/explicadora de la part matemàtica (`cabra.rol = "narradora"`/`"explica"`, es veu des d'una cantonada mentre assenyala el gràfic), hook ràpid o CTA (`CabraCTA`), o no aparèixer. L'agent la proposa a `mascota` i a `scene.cabra`, mai la imposa.
- Violaciones a estas reglas resultarán en guiones con 0% de retención en TikTok/Reels.

Cuando el usuario da un concepto matemático o físico (ej. "Quiero hacer un vídeo sobre la multiplicación de matrices"), el agente actuará como **guionista viral de divulgación científica** y generará:

1. **El Hook (0-3s):** Una curiosidad real impactante, paradoja o aplicación inesperada del mundo real (videojuegos, IA, ingeniería, física) que atrape la atención de inmediato. **Redactado en catalán natural, directo y en frases cortas.**

2. **La Conexión y Explicación Visual (3-40s):** Cómo esa curiosidad se resuelve o explica con el concepto matemático/físico (ej. operar filas por columnas, rotar planos, etc.). **Redactado en catalán natural, dinámico, directo y con frases cortas y rítmicas** fáciles de locutar con energía. Cada frase debe ir acompañada de:

   - `[VISUAL]:` Etiqueta de animación exacta (matriz, plano 3D, vector, alerta roja)
   - `[SFX]:` Efecto de sonido que se disparará cuando el usuario pronuncie la palabra clave

3. **El Cierre / Twist final (40-50s):** Un remate rápido que deje ganas de volver a ver el bucle.

4. **Formato de salida obligatorio (artefactos del vídeo actual, se sobrescriben):**
   - `guions/guio_actual.md`: guion completo.
   - `guions/storyboard.json`: plan visual/SFX estructurado; **obligatorio** y con el mismo texto de voz que el guion.
   - El storyboard incluye la **decisión de mascota** (el agente la propone, no la impone): `"mascota": {"apareix": true|false, "rol": "narradora"|"explica"|"hook"|"cta"|"cap", "nota": "..."}`.
   - Els storyboards nous han d'anar **amb `"version": 2`** i declarar per a cada escena `look` ("story"|"math"), `backdrop`, `characters` (`{kind, framing, expressions, states, role}`), `props` i, si n'hi ha, `cabra` (`{rol, gestures, expressions}`). Si una escena demana un personatge/escenari/prop/expressió/estat/gest que encara NO existeix al kit, declara'l a `nous` (el validador `assets:check` el detectarà).
   - Marca con `[COMPROBAR]` cualquier dato, cifra o fuente dudosa: el usuario la revisará antes de grabar.
   - No copies zonas seguras ni píxeles de guiones anteriores: el layout real vive en `src/lib/safe.ts` (Fase A) i `src/lib/v2/style.ts` (estètica v2).

**Reglas de redacción en catalán:**
- Frases cortas (máx. 12-15 palabras)
- Vocabulario accesible pero preciso
- Ritmo variado: alternar frases largas con muy cortas para energía
- Evitar construcciones demasiado formales o escritas
- Usar conjunts verbals actius i entonació natural

**Una vez creados `guions/guio_actual.md` y `guions/storyboard.json`, el agente se detiene y muestra el guion al usuario para que llege i grabi la seva veu.**

---

### FASE 2: De Mi Voz a Transcripció i Timing Alineats

**Comando disparador:** `"Audio listo"` / `"Ya he subido veu.mp3"` / `"Voice recorded"`

### Pas 2.1: Neteja automàtica d'àudio (sense copiar prompt)

 Quan l'usuari ha gravat la seva veu i l'ha desada a `public/audio/veu.mp3` o `public/audio/veu.wav`, l'agent executarà automaticament:

```bash
cd /Users/team/Damia/Reels_Pipeline
source /Users/team/Damia/.venv/bin/activate

# Neteja lossless de silencis (veu.mp3/wav/m4a -> veu.wav)
python scripts/eliminar_silencis.py

# Generar els timestamps exactes amb Whisper (prefereix veu.wav)
python scripts/transcribe.py
```

### Pas 2.2: Transcripció, revisió i correcció (les teves paraules manen)

1. **`python scripts/transcribe.py`** - Extrau amb `faster-whisper` (català `language="ca"`, `large-v3`) els temps exactes paraula per paraula a `public/audio/timestamps.json`:
   ```json
   {"duration": float, "full_text": str, "audio": "audio/veu.wav", "words": [{"word": str, "start": float, "end": float}]}
   ```

2. **L'agent IMPRIMEIX la transcripció completa** (`full_text`) al xat i **s'atura**. Com que és català i sovint es diu una cosa diferent del guió, la transcripció s'ha de revisar sempre.

3. **L'usuari respon amb la transcripció corregida** (text pla). L'agent la desa a `public/audio/transcripcio_corregida.txt` i executa:
   ```bash
   python scripts/apply_transcript.py --corrected public/audio/transcripcio_corregida.txt
   ```
   Aquest script re-alinea les paraules corregides amb els temps de Whisper (les paraules noves s'interpolen entre veïnes) i **sobreescriu**:
   - `public/audio/timestamps.json` → paraules corregides + temps reals.
   - `guions/storyboard.json` → camp `voice` de cada escena.
   - `guions/guio_actual.md` → línies `**VEU:**`.

   **Regla d'or:** sempre manen les paraules corregides que envia l'usuari. Si en corregir desapareix un `keyword` d'un SFX, el storyboard (i el `[SFX]` del guió) s'ajusten a la paraula que s'ha dit de veritat.

4. **Validar i generar el timing:**
   ```bash
   npm run validate:storyboard
   npm run validate:alignment   # l'exactitud ha de pujar després de corregir
   npm run timing               # opcional: src/generated/timing.json
   ```

### Pas 2.3: Cruce de dades i alineament

1. **`python scripts/transcribe.py`** - Extraer amb `faster-whisper` (en català `language="ca"`) els temps exactes palabra per palabra a `public/audio/timestamps.json` amb la estructura:
   ```json
   {"duration": float, "full_text": str, "audio": "audio/veu.wav", "words": [{"word": str, "start": float, "end": float}]}
   ```

2. **Cruce de datos:** Cruzar `guions/guio_actual.md` y `guions/storyboard.json` amb els milisegons reals de `public/audio/timestamps.json` per alinear cada paraula del guió i cada SFX amb el seu timestamp exacte.

3. **Pas següent:** Un cop validat l'alineament (`validate:storyboard`, `validate:alignment`, `timing`), es passa a la **FASE 3** (programació dels `.tsx` i visuals) i, només després de la revisió i vist i plau de l'usuari a `npx remotion studio`, a la **FASE 4** (renderitzat final).

**Flux tècnic:**
```
public/audio/veu.(mp3|wav|m4a) → scripts/eliminar_silencis.py → public/audio/veu.wav
public/audio/veu.wav → scripts/transcribe.py → public/audio/timestamps.json
public/audio/timestamps.json + transcripcio_corregida.txt → scripts/apply_transcript.py
  → timestamps.json + storyboard.json + guio_actual.md corregits
FASE 3: guions/* + timestamps.json → src/Reel-{NOM}.tsx → npx remotion studio (revisió i modificacions de l'usuari)
FASE 4 (amb vist i plau): npx remotion render → mix_audio.py → qc.mjs → video final
```

---

## Tokens de Diseño

### Paleta de Colores
- **Fondo técnico:** `#07090E` (negro muy oscuro con matiz azulado)
- **Acento Cyan neón:** `#00F5D4` (para subtítulos, highlights, líneas de conexión)
- **Acento Violeta neón:** `#8B5CF6` (para fórmulas KaTeX, efectos de magia, secundario)
- **Acento Ámbar neón:** `#F59E0B` (para advertencias, elementos principales, CTA)
- **Texto secundario:** `#A3A8AD` (gris frío para texto explicativo)
- **Fondo grid:** `rgba(0, 245, 212, 0.03)` grid técnico sutil

### Físicas y Animaciones
- **Spring de Remotion:** `spring()` con configuración `damping: 20, stiffness: 150` para movimientos elásticos
- **Rule de cambio visual:** Cada 2-2.5 segundos (basado en `visualChangeMs` y `fps`)
- **Márgenes seguros 9:16:** Zona segura interna del 85% del ancho/alto para evitar corte en Reels/TikTok
- **Easing functions:** ` easeOutCubic` para entradas, `easeInCubic` para salidas

### Composición Visual
- **Fondo:** Oscuro técnico con grid sutil (2px spacing, opacidad 3%)
- **Zona de subtítulos:** Barra inferior segura `1280-1480 px` (200 px) con fondo rgba(0,0,0,0.68).
- **Contador superior:** Monoespaciado, color cyan, muestra el tiempo actual / total
- **Fórmula KaTeX:** Área central con fondo rgba(0,0,0,0.8), bordes ligeramente rádiused
- **Elementos 3D:** Planos con materiales neón, iluminación ambiente suave

### SFX (Efectos de Sonido)
- `pop.wav`: Aparecimiento de números/etiquetas (0.08s)
- `whoosh.wav`: Intercambio de filas/columnas o giro cámara 3D (0.25s)
- `click.wav`: Pasos de cálculo y contadores (0.04s)
- `impact.wav`: Hook inicial y revelaciones clave (0.4s)
- `alert.wav`: Errores típicos o alertas (0.25s, doble tono)
- `keyboard.wav`: Tecla mecánica para UI/chat/inputs (0.06s)
- `swipe.wav`: Lliscament tàctil per a carrusels/transicions (0.22s)

Todas las palabras clave marcadas con `[SFX]` en el guion deben disparar su efecto correspondiente sincronizado con el audio.

### Storyboard.json Estructura

`guions/storyboard.json` es el manifiesto del vídeo actual. Debe coincidir con `guions/guio_actual.md` y se valida con `npm run validate:storyboard`. Remotion **no** lo lee en render: el `Reel-{NOM}.tsx` debe derivar de él `KEY_SPEC`, `KEYWORDS` y `buildSfx`. No hay un script que lo genere: lo crea el agente en Fase 1, junto al guion. Si falta o está desactualizado, `validate-alignment.ts` cae a `guio_actual.md` y solo valida la voz.

```json
{
  "title": "Títol curt del vídeo",
  "width": 1080,
  "height": 1920,
  "fps": 60,
  "durationTotal": 45,
  "scenes": [
    {
      "id": "hook",
      "start": 0,
      "duration": 3,
      "voice": "Text exacte del bloc **VEU:** del guió.",
      "visual": "phone-rotate-to-pixel-rain",
      "sfx": [
        {"keyword": "mòbil", "file": "whoosh"},
        {"keyword": "píxels", "file": "impact"}
      ]
    },
    {
      "id": "twist",
      "start": 25,
      "duration": 13,
      "voice": "Text exacte del segon bloc **VEU:**.",
      "visuals": ["split-screen-3d-phone", "katex-AB-neq-BA"],
      "details": "Descripció opcional de la composició visual.",
      "sfx": [{"keyword": "ordre", "file": "alert"}]
    }
  ],
  "transitions": ["fade", "slide", "glitch"],
  "visualStyle": "dark-neon-3b1b",
  "colorPalette": ["#07090E", "#00F5D4", "#8B5CF6", "#F59E0B"],
  "mascota": {"apareix": true, "nota": "Proposta de l'agent: surt al hook i al CTA"}
}
```

---

## Comandos de Desarrollo

### Iniciar estudio
```bash
# Estructura completada (PASOS 1-5)
# Para iniciar Fase 1, decir: "Nuevo vídeo sobre [tema]"
```

### Ejecutar Fase 1
```bash
# El agente sobrescribe guions/guio_actual.md + guions/storyboard.json del vídeo actual
npm run validate:storyboard
```

### Ejecutar Fase 2
```bash
source /Users/team/Damia/.venv/bin/activate
python scripts/eliminar_silencis.py
python scripts/transcribe.py
# L'agent imprimeix la transcripció i s'atura; l'usuari envia la correcció.
python scripts/apply_transcript.py --corrected public/audio/transcripcio_corregida.txt
npm run validate:storyboard
npm run validate:alignment
npm run timing
```

### Previsualitzar (FASE 3 — abans de renderitzar)
```bash
npx tsc --noEmit
npx remotion studio
```

### Renderizar y entregar (FASE 4 — només amb el vist i plau de l'usuari)

**Regla obligatòria d'entrega (sense excepcions):**
- **MAI renderitzar una versió sense subtítols.** Tots els renders porten subtítols sempre.
- **Sempre generar dues versions:** una **amb música** i una **sense música** (subtítols en totes dues).
- **La música, sempre a `--music-vol 0.06`** (molt per sota de la veu). Mai al volum de les primeres versions.
- No cal la versió `-sin-subs`.

```bash
npm run preview -- Reel-{NOM} 0-479

# Render únic, sempre AMB subtítols
npx remotion render src/index.ts Reel-{NOM} out/Reel-{NOM}.mp4 \
  --image-format=png --crf=16 --audio-bitrate=320k

# 1) Versió AMB música (sempre a volum baix)
python3 scripts/mix_audio.py out/Reel-{NOM}.mp4 \
  --music public/music/intriga.wav --voice public/audio/veu.wav \
  --music-vol 0.06 --out out/Reel-{NOM}-FINAL.mp4

# 2) Versió SENSE música
python3 scripts/mix_audio.py out/Reel-{NOM}.mp4 --no-music \
  --out out/Reel-{NOM}-sense-musica.mp4

# QC de totes dues
node scripts/qc.mjs --video out/Reel-{NOM}-FINAL.mp4 --out out/Reel-{NOM}-qc.json
node scripts/qc.mjs --video out/Reel-{NOM}-sense-musica.mp4 --out out/Reel-{NOM}-sense-musica-qc.json
```

`scripts/deliver.sh` encara renderitza una versió `-sin-subs`: **no usar-lo** per a entregues noves; fes els passos de dalt. Música per defecte recomanada: `public/music/intriga.wav` (estil Stranger Things) **sempre amb `--music-vol 0.06`**: la música ha de quedar molt per sota de la veu, mai al volum alt de les primeres versions.

### Música y QC sueltos
```bash
npm run music
npm run qc -- --video out/Reel-{NOM}-FINAL.mp4 --stills
npm run timing   # src/generated/timing.json a partir de guió + timestamps
```

### Ver este AGENTS.md
```bash
cat AGENTS.md
```

---

## Estructura del Proyecto

```
Reels_Pipeline/                  (raíz)
  /guions/                       (artefactos del vídeo actual, se sobrescriben)
    guio_actual.md               (guion generado en Fase 1)
    storyboard.json              (plan visual/SFX generado en Fase 1)
  /public/
    /audio/
      veu.wav / veu.mp3          (voz grabada por el usuario)
      timestamps.json            (generado por Whisper; incluye ruta de audio)
      /sfx/                      (banco legacy de efectos)
    /sfx/                        (banco de efectos del kit nuevo)
      pop.wav, whoosh.wav, click.wav, impact.wav, alert.wav, keyboard.wav, swipe.wav
    /music/                      (loops CC0: curious, tense, triumphant)
  /scripts/
    transcribe.py                (Whisper en catalán, large-v3 por defecto)
    apply_transcript.py          (transcripción corregida → timestamps + guió + storyboard)
    eliminar_silencis.py         (limpieza de voz → public/audio/veu.wav)
    generate_music.py            (loops CC0 con numpy)
    mix_audio.py / mix_audio.sh  (ducking + loudnorm -14 LUFS)
    qc.mjs                       (control de calidad del render)
    validate-storyboard.ts       (esquema, voces y SFX del storyboard)
    validate-alignment.ts        (guion/storyboard ↔ Whisper)
    build_timing.ts              (timing.json: escenas/SFX + exactitud, usa align.ts)
    preview.sh / deliver.sh      (preview y entrega dual)
  /src/
    Reel-{NOM}.tsx               (nuevo por vídeo; nunca editar los antiguos)
    MathReel.tsx                 (composición Remotion base)
    lib/reelKit.tsx              (motor visual compartido)
    lib/safe.ts                  (PLATFORM_SAFE + LAYOUT)
    fonts.ts                     (Inter + JetBrains Mono)
    scenes/                      (escenas individuales)
    utils/                       (utilidades KaTeX, GSAP)
  /out/                          (renders, previews, QC)
  /Users/team/Damia/.venv/       (entorno Python)
  COMO-REHACERLO.md              (guía de entrega)
  FLUJO_NUEVO_VIDEO.md           (flujo de prompting paso a paso por vídeo)
  package.json / package-lock.json (dependencias Node)
  AGENTS.md                      (este archivo)
  CLAUDE.md (copia para Claude)
```

### Artefactos por vídeo

| Archivo | Ciclo de vida |
|---|---|
| `guions/guio_actual.md` | Se sobrescribe en Fase 1 |
| `guions/storyboard.json` | Se sobrescribe en Fase 1; obligatorio |
| `public/audio/veu.wav` / `veu.mp3` | Se reemplaza al grabar |
| `public/audio/timestamps.json` | Se regenera con `transcribe.py` |
| `src/Reel-{NOM}.tsx` | Nuevo por vídeo; nunca editar los antiguos |
| `out/*` | Entregables del render |

---

## Control de Calidad

### Verificaciones antes de renderizar:
- [ ] `guions/guio_actual.md` existe y sigue el formato de 2 fases
- [ ] `guions/storyboard.json` existe, pasa `npm run validate:storyboard` y sus voces coinciden con el guion
- [ ] `public/audio/timestamps.json` generado y palabras alineadas con el guion
- [ ] `npm run validate:alignment` pasa sin avisos de storyboard desactualizado
- [ ] Todos los SFX existen en `public/sfx/` (7/7)
- [ ] El primer segundo ya tiene un evento visual (zoom, impacto, partícula o entrada grande); nada estático
- [ ] Los datos dudosos del guion están marcados con `[COMPROBAR]`
- [ ] `src/Reel-{NOM}.tsx` compila sin errores de TypeScript
- [ ] Los timestamps de palabras no se superponen ni se saltan
- [ ] La duración total no excede los 80 segundos (60 ideales + 20 de margen)
- [ ] El ratio 1080x1920 se mantiene en toda la composición
- [ ] Les simulacions geomètriques (vectors, corbes, connexions) utilitzen `@remotion/paths` (`evolvePath`) i `@remotion/shapes` en lloc de càlculs SVG manuals propensos a errors.

### Errores comunes:
- **Storyboard ausente/desactualizado:** Regenerarlo en Fase 1 junto al guion. El fallback de `validate-alignment.ts` solo valida la voz; los SFX no se comprueban.
- **Timestamps desalineados:** Reejecutar `scripts/transcribe.py` con mejor calidad de audio
- **SFX tardíos/anticipados:** Ajustar los `start`/`end` en `timestamps.json` manualmente en +/- 50ms
- **Frases muy largas:** Dividir en dos subtítulos con transición intermedia
- **Fondo cortado:** Verificar márgenes seguros 9:16 en la zona de renderizado

---
## DEPENDÈNCIES & AVAILABLE RESOURCES

### Colores (tokens.ts)
- `COLORS.bg`: `#07090E` - fondo técnico
- `COLORS.cyan`: `#00F5D4` - acento neón
- `COLORS.violet`: `#8B5CF6` - fórmules KaTeX
- `COLORS.amber`: `#F59E0B` - advertències/CTA
- `COLORS.muted`: `#A3A8AD` - text secundari
- `COLORS.alert`: `#FF3B5C` - alertes
- `COLORS.grid`: `rgba(0, 245, 212, 0.03)` - grid sutil
- `COLORS.subtitleBar`: `rgba(0, 0, 0, 0.6)` - barra subtítols
- `COLORS.formulaBg`: `rgba(0, 0, 0, 0.8)` - fòrumula KaTeX

### Paràmetres de vídeo (tokens.ts)
- `VIDEO.width`: `1080`, `VIDEO.height`: `1920`, `VIDEO.fps`: `60`
- `VIDEO.maxSeconds`: `80` - durada màxima del Reel (60 ideals + 20 de margen)

### Config física
- `SPRING_CONFIG`: `{damping: 20, stiffness: 150}` - spring Remotion
- `VISUAL_CHANGE_MS`: `2250` - canvi visual cada 2-2.5 s

### Zones segures 9:16
- `SAFE`: marges del 7% esquerra/dreta/amunt, 7% baix; àrea interna 85%
- `SUBTITLE_BAR_HEIGHT`: `15%` del viewport (llegacy; els vídeos nous usen `LAYOUT.captionHeight = 200`)
- **Estètica v2:** les escenes story cobreixen TOTA la pantalla (1080×1920) sense marges centrats; els subtítols v2 són a dalt sense barra (`LAYOUT_V2` de `src/lib/v2/style.ts`).

### SFX disponibles (public/sfx/)
- `pop.wav`: apareixement d'numbers/etiquetes (0.08s)
- `whoosh.wav`: interchange de files/columnas o gir camera 3D (0.25s)
- `click.wav`: passos de càlcul i contadors (0.04s)
- `impact.wav`: hook inicial i revelacions clau (0.4s)
- `alert.wav`: errors tèpics o alertes (0.25s, doble ton)
- `keyboard.wav`: tecla mecànica per UI/xat/inputs (0.06s)
- `swipe.wav`: lliscament tàctil per carrusels/transicions (0.22s)

### SFX names (tokens.ts SFX_NAMES)
`["pop", "whoosh", "click", "impact", "alert", "keyboard", "swipe"]`

### Llibreries d'Animació Matemàtica i Visual (Ús Prioritari)
Tens instal·lades les llibreries oficials de geometria de Remotion i les seves Agent Skills oficials. **És obligatori prioritzar-les** per sobre de crear SVG o CSS complexos a mà:
- **`@remotion/paths` (`evolvePath`, `interpolatePath`, `getPointAtLength`, `getTangentAtLength`):**
  - Usa `evolvePath(progress, path)` per dibuixar progressivament qualsevol gràfica matemàtica, vector, fletxa, paràbola o contorn de matriu (efecte traç *3Blue1Brown*).
  - Usa `getPointAtLength(path, length)` per obtenir les coordenades exactes `(x, y)` de la punta d'un vector o corba en moviment i col·locar-hi partícules brillants o etiquetes de KaTeX que segueixin la trajectòria sense desquadrar-se.
- **`@remotion/shapes` (`<Triangle>`, `<Circle>`, `<Rect>`, `<Polygon>`, `<Star>`, `makeTriangle`, `makeCircle`):**
  - Usa'ls per renderitzar figures geomètriques netes o generar paths SVG matemàticament exactes combinats amb `evolvePath`.
- **`@remotion/motion-blur` (`<Trail>`, `<CameraMotionBlur>`):**
  - Quan hi hagi un moviment ràpid associat a `whoosh.wav` (intercanvi de files/columnes, rotació de vectors o transició), envolta l'element en `<Trail lagInFrames="{0.2}" layers="{5}" trailOpacity="{0.4}">` per generar una estela de moviment neó d'alta retenció visual.

## ESTÈTICA v2 (`src/lib/v2/`) — font única de veritat per a vídeos nous

Tota l'estètica rica i dinàmica v2 s'importa d'un sol lloc: `src/lib/v2/`. El guió (Fase 1) es decideix **contra aquest catàleg**, i la programació (Fase 3) es munta amb aquests components. Catàleg de noms vàlids: `src/lib/v2/catalog.ts` (`CHARACTER_KINDS`, `EXPRESSIONS`, `BODY_STATES`, `BACKDROP_KINDS`, `PROP_KINDS`, `CABRA_GESTURES`, `MASCOTA_ROLES`).

### Fitxers
| Fitxer | Conté |
|---|---|
| `style.ts` | paletes `S` (story) i `NEON` (math), `LAYOUT_V2`, helpers `Clk`/`sp2`/`win2`/`prog2`… |
| `talk.ts` | `mouthAt` + `voiceActivity` (lip-sync i ducking a partir de les paraules). |
| `faces.tsx` | `FACE_PRESETS`, `exprAt`, `blinkAt`, `gazeAt`, component `Face`. |
| `characters.tsx` | `Character`, `CharacterRow`, `OUTFITS`, `poseFor` (estats). |
| `backdrops.tsx` | `Backdrop` + `BACKDROPS` (escenaris a pantalla completa). |
| `props.tsx` | `Prop` + `PROPS` (objectes grans) + `LabelCard`/`StatBadge`/`PillButton`. |
| `cabra.tsx` | `Cabra`, `CabraExplica`, `CabraCTA`, `FollowCTA`, `gesturePose`. |
| `stage.tsx` | `StoryScene`, `MathScene`, `Captions`, `BigStatement`, `SpeechBubble`, `Flash`, `SfxTrackV2`, `SFX_MASTER`, `SFX_DUCK`. |
| `catalog.ts` | llistes de noms vàlids + `WHERE_TO_IMPLEMENT` (per `assets:check`). |

### Escenes
- **`StoryScene`** (`look:"story"`): escenari a PANTALLA COMPLETA (`backdrop`) + personatges grans. Cobreix tot el llenç, sense marges centrats: càmera amb push-in lent (`zoom`), keyframes (`cam`), punch-zooms (`punch`), paral·latge de fons automàtic. Fills en coordenades 1080×1920.
- **`MathScene`** (`look:"math"`): negre neó `NEON.bg` + grid tècnic + vinyeta. Fills = simulació matemàtica (KaTeX, `evolvePath`, `@remotion/paths`).
- Transicions per escena: `enter`/`exit` amb `"fade"|"whip"|"zoom"|"cut"`.

### Personatges i cabra
- **`Character`**: cartoon pla, contorn gruixut `S.ink = #2A1A12`. Arquetips (`kind`), expressions (`expression`/`expr`), estats (`state`), framing (`full`/`bust`/`face`). Fan **lip-sync real** amb la veu (`speaking` + `c.words`), parpellegen (`blinkAt`), respiren i miren. Canvia d'expressió cada 1-2 s per retenir.
- **`Cabra`**: mascota presentadora cartoon (vista frontal/¾). `CabraExplica` = narra la part matemàtica des d'una cantonada i assenyala el gràfic (`pointAt`); `CabraCTA` = hook final: entra corrent, s'apropa a primer pla, parla, pica l'ullet i assenyala el botó `SEGUEIX-ME` (`FollowCTA`). Estil `"cartoon"` (story) o `"neon"` (math).
- **Proposta de la cabra a Fase 1**: `mascota.rol` (`narradora`/`explica`/`hook`/`cta`/`cap`) + `scene.cabra` (`rol`, `gestures`, `expressions`). Si el guió demana explicació matemàtica, proposa `rol:"explica"` o `"narradora"`.

### Subtítols i frase clau
- **`Captions`** (`position="top"` per defecte): subtítols grans (~74 px) **sense barra**, paraula activa blanca i més gran, passades blanques, futures grises, claus en `accent` (amber). Ombra forta + scrim degradat.
- **`BigStatement`**: frase clau inferior gran (2 línies, 1a blanca 2a accent amb glow). Per les frases crida dels hooks/CTA.

### SFX (suaus, amb ducking)
- Els vídeos nous fan servir el banc **`public/sfx/soft/`** (mateixos 7 noms, passa-baixos + pic 0.6 ≈ −3 dB) amb `SFX_MASTER = 0.4` (≈ −10 dB respecte la v1) i **ducking** `SFX_DUCK = 0.5` sota la veu (`voiceActivity`): mentre parles, l'SFX baixa ≈ −6 dB i només puja als silencis. Resultat: la teva veu SEMPRE queda per sobre.
- `SfxTrackV2` rep `sfxList`, `fps`, `total`, `gain` (multiplica), `words` (per al ducking) i `dir="sfx/soft"`. `sfxGain` de `MathReelProps` permet baixar-ho tot encara més.
- Els originals de `public/sfx/` són **legacy**; no s'usen en vídeos nous.

### Marquem com a legacy (vídeos nous NO els fan servir)
`ReelStage` → `ReelStageV2` · `Avatar2D` → `Character` · `Mascota` (cabra neó) i `CabraMallorquina` (realista) → `Cabra` · `SfxTrack` → `SfxTrackV2` · subtítols amb barra → `Captions` sense barra.

### Galeria d'inspecció
Composició `Kit-Galeria` (`src/KitGaleria.tsx`, 30 s) per revisar a Studio: recorre escenaris, arquetips amb expressions, la cabra amb gestos + CTA i els subtítols v2 sobre fons clar/fosc. No es renderitza per entregar.

### Taula de correccions de subtítol (SUBTITLE_FIXES, MathReel.tsx:182-191)
| Original | Corregit |
|---|---|
| `tarjeta` | `targeta` |
| `tergeta` | `targeta` |
| `pixels` | `píxels` |
| `és gracis` | `és gràcies a` |
| `gracis` | `gràcies a` |
| `l'hora` | `alhora` |
| `votar` | `botar` |
| `oposició` | `posició` |

### Noms de composicions registrades a Root.tsx
- `MathReel` - composició original (frame 0-8s)
- `MathReel-V2` - versió mobile amb descomposició sincronitzada i bucle recompost
- `Reel-Limit10` - límit, error 1/0 i CTA amb bucle perfecte
- `Reel-Socorrista` - el socorrista i la llum: Llei de Snell + Principi de Fermat, bucle perfecte
- `Kit-Galeria` - inspecció del kit v2 (escenaris, arquetips, cabra, subtítols); només Studio

### Nomenclatura per a nous vídeos
Cada vídeo nou ha de:
1. Crear un fitxer `src/Reel-{NOM}.tsx` (p. ex. `Reel-Limit10`, `Reel-Limit10-V2`)
2. Registrar la composició a `src/Root.tsx` amb un bloc `<Composition id="Reel-{NOM}" .../>`
3. El nom de l'id ha de coincidir amb el nom del fitxer (sense l'extensió .tsx)
4. Actualitzar `VOICE_CANDIDATES` a `Root.tsx` si el fitxer d'àudio té un nom diferent
5. El timestamp `durationInFrames` es calcula com `VIDEO.fps * segons` on segons < `VIDEO.maxSeconds` (80s)

### Estructura mínima per a un nou `src/Reel-{NOM}.tsx` (màx. 350-450 línes)

**PROHIBIT** reescriure `SUBTITLE_FIXES`, els subtítols, el fons, el SFX engine, la cabra, els personatges o el cor CTA dins de `src/Reel-{NOM}.tsx`: tot això viu a `src/lib/reelKit.tsx` (kit universal) i a `src/lib/v2/` (estètica v2).

Un vídeo nou es munta amb **`ReelStageV2`** (o `StoryScene`/`MathScene`) de `src/lib/v2/stage.tsx`; el `ReelStage` del kit és **legacy** (per a vídeos antics). Tot s'importa de `./lib/reelKit` (que re-exporta el kit v2) i/o de `./lib/v2/*`. **PROHIBIT modificar `reelKit.tsx`, `stage.tsx` o els fitxers v2 quan es crea un vídeo nou; només importar-los.**

L'arxiu `src/Reel-{NOM}.tsx` només ha de contenir, en aquest ordre:

1. `KEY_SPEC` (`as const`), `KEYWORDS` (`Set<string>`) i opcionalment `FIXES` (`Record<string,string>`).
2. `modeAt(c)` → `HudMode` per al HUD (només si el vídeo usa el HUD legacy).
3. `buildSfx(K)` → `Sfx[]` (usar `shepardRiser` / `accelClicks` per a tensió).
4. Helpers matemàtics específics del tema.
5. Blocs visuals 1 a 5 (components purs `({c}) => …` que només depenen de `c.t`, `c.K`, `c.frame`). Els blocs d'escena "story" van dins `StoryScene` i els de "math" dins `MathScene`.
6. El component exportat, amb aquest esquelet (v2):

```tsx
import React, {useMemo} from "react";
import {AbsoluteFill} from "remotion";
import type {MathReelProps} from "./lib/types";
import {useReel, shepardRiser, type Sfx /* …primitives + ReelStageV2… */} from "./lib/reelKit";

const KEY_SPEC = {a: ["paraula", 0, 1.2], b: ["altra", 3, 4.5] /* cronològic */} as const;
const KEYWORDS = new Set(["paraula", "altra"]);

export const ReelNom: React.FC<MathReelProps> = ({timestamps, voiceFile}) => {
  const {c, cues, K, total} = useReel(timestamps, KEY_SPEC, undefined, KEYWORDS);
  const sfx = useMemo(() => buildSfx(K, cues), [K, cues]);
  return (
    <ReelStageV2 c={c} cues={cues} sfx={sfx} total={total} voiceFile={voiceFile} sfxGain={1} duck>
      <Bloc1 c={c} /> <Bloc2 c={c} /> <Bloc3 c={c} /> <Bloc4 c={c} /> <Bloc5 c={c} />
    </ReelStageV2>
  );
};
```

---

## MANUAL DEL KIT: `src/lib/reelKit.tsx` (font única de veritat)

Tot s'importa de `"./lib/reelKit"`. **No cal llegir cap altre fitxer** (ni `ReelLimit10.tsx`, ni `components/*`). Llenç fix 1080×1920 (`W`, `H`). Temps SEMPRE en segons (`c.t = frame/fps`). Colors amb alfa (`${color}55`) exigeixen hex de 6 dígits.

### Tokens
| Export | Valor |
|---|---|
| `C` | `{bg:#07090E, grid:#141A29, cyan:#00F5D4, violet:#8B5CF6, amber:#F59E0B, coral:#FF2A85, gray:#A3A8AD, white:#F4F7FA}` |
| `MONO`, `SANS` | font-family strings (JetBrains Mono / Inter) |
| `W`, `H` | `1080`, `1920` |
| `SPRING` | `{damping:20, stiffness:150, mass:1}` |
| `PLOT` | `{left:70, right:1010, top:470, bottom:1240}` àrea del pla cartesià (sobre dels subtítols) |
| `DEVICE` / `SCREEN` | mòbil `{w:560,h:1140,cx:540,cy:850,inset:22}` / pantalla `{w:516,h:1096}` |
| `COVER_K` | escala perquè un node 1080×1920 cobreixi `SCREEN` |

### Tipus
`Ctx<K> = {t, fps, frame, K, tEnd}` · `Clock = {t, fps}` · `Word = {text, norm, start, end, key}` · `Cue = {start, end, words: Word[]}` · `KeySpec = Record<string, readonly [needle: string, afterSec: number, fallbackSec: number, occurrence?: number]>` · `Sfx = {file: "pop"|"whoosh"|"click"|"impact"|"alert"|"keyboard"|"swipe"; at: number; vol?: number; rate?: number}` · `HudMode = {label: string; color: string; alert?: boolean; hidden?: boolean}` · `View = {x0, x1, y0, y1}`.

### Orquestració (el que fa servir el 95% dels vídeos)
- `useReel(timestamps, keySpec, fixes?, keywords?) → {c, cues, words, K, total}`: hook que fa `prepareWords` + `buildCues` + `buildKeys` i construeix `c` (`tEnd = (durationInFrames-1)/fps`).
- `<ReelStage c cues modeAt sfx total voiceFile? showSubtitles? captionPosition? safeOverlay? >{blocs}</ReelStage>`: fons grid → children → vinyeta → `Hud` → `Subtitles` → `<Audio voiceFile>` → `SfxTrack`. `modeAt: (c) => HudMode`, `sfx: Sfx[]`, `total: number` (durationInFrames). `captionPosition="top"` mou els subtítols a la zona segura superior (240-440) i **oculta el HUD** per deixar neta la part alta.

### Subtítols i claus temporals
- `prepareWords(ts, customFixes?: Record<string,string>, keywordsSet?: Set<string>|string[]) → Word[]`. Aplica `SUBTITLE_FIXES` per defecte + `customFixes` (claus en minúscula, tolera puntuació final: `"coet."`→ fix de `"coet"`+`.`). `key=true` si la paraula té `**…**` o `norm ∈ keywordsSet`. `norm` = minúscula sense puntuació final ni article elidit (`l'`, `d'`).
- `buildCues(words) → Cue[]`: màx. 4 paraules / 24 caràcters, talla a `gap > 0.35 s` i `[.?!…:]`.
- `buildKeys(words, keySpec) → Record<clau, segons>`: per a cada clau cerca la 1a paraula amb `norm.startsWith(needle)` i `start ≥ after-0.05` (si cau a >6 s del fallback, usa fallback). Sempre estrictament creixent (`+0.05`) segons l'ordre d'inserció: **escriu KEY_SPEC en ordre cronològic i amb claus no numèriques.** `findTime(words, needle, after, fallback)` n'és el nucli.
- `<Subtitles c cues position?="bottom"|"top" />`: `bottom` = `top:1280, h:200`; `top` = `LAYOUT.captionTopAlt` (240). Fons `rgba(0,0,0,.68)`, 68 px, activa cyan / clau amber amb xip / passada blanca / futura gris, multilínia.
- `<KeywordChip text size? color? pastColor? active? past? chip? />`: paraula/etiqueta karaoke reutilitzable (subtítols, CTA, comptadors). `chip` posa fons del color i text fosc quan està activa.

### Matemàtiques i interpolació
`clamp(v,a=0,b=1)` · `lerp(a,b,k)` · `easeOutCubic/easeInCubic/easeInOutCubic(x)` · `prog(t,a,b,ease?)` 0→1 entre a i b (b≤a = esglaó) · `interp(t, xs[], ys[])` lineal per trams tolerant · `win(t,a,b,fin=0.2,fout=0.2)` opacitat 0..1 amb fade (0 fora de [a,b)) · `blink(t,hz)→boolean` · `jitter(seed,amp)` soroll determinista ∈[-amp,amp] · `sp(c,start)` spring `SPRING` 0→~1 (pot passar d'1; `clamp` si cal) · `fmt(v,dec)` coma decimal · `fmtClock(s)` `mm:ss.d`.

### Càmera cartesiana 2D
- `mapX(view,x)`, `mapY(view,y)`: coordenades matemàtiques → píxels dins `PLOT`.
- `ticks(a,b) → {s, out[]}` marques netes; `decimalsFor(step)` decimals per etiquetar.
- `lerpView(a,b,k) → View`: zoom geomètric (exponencial) amb origen ancorat; per a zooms de ×1 a ×1000.
- `mathPath(view, fn:(x,t)=>number, xMin, xMax, samples=200, t=0) → string d`: traç SVG de `y=f(x,t)`; talla a asímptotes/NaN/∞ (ones, hipèrboles, paràboles, interferències). Per animar el traç, passa'l a `evolvePath` de `@remotion/paths` (obligatori per l'Estàndard Visual) i ancora punts amb `getPointAtLength`.

### Primitives visuals
- `<BackgroundGrid vignette? />`: fons `#07090E` + malla 120/24 px (+ vinyeta). `ReelStage` ja l'inclou.
- `<Glows idPrefix="rk" />`: va DINS de cada `<svg>`; defineix filtres `{p}-glow` (σ6), `{p}-bloom` (σ18), clipPath `{p}-plot` (àrea PLOT) i gradient `{p}-beam`. `fx(idPrefix="rk") → {glow, bloom, plot, beam}` retorna els `url(#…)` (p. ex. `filter={fx().glow}`, `clipPath={fx().plot}`).
- `<Tex tex size color? glow? display? />`: KaTeX. Escapa `\\` en strings JS. Color en fórmula: `\\color{#FF2A85}{?}`.
- `<FormulaBox y=340 opacity=1 scale=1 border=C.violet>{<Tex/>}</FormulaBox>`: caixa centrada superior (per defecte `LAYOUT.formulaTop`).
- `<Hud c modeAt />`: top 240; `● label` (color de `modeAt`; `hidden` buida el text per parpellejar), rellotge `mm:ss.d / total` cyan, barra de progrés (coral si `alert`). S'omet quan `captionPosition="top"`.
- `<SfxTrack sfxList fps total dir="sfx" />`: `<Audio src=public/{dir}/{file}.wav volume=vol??0.8 playbackRate=rate??1>` a `at`. Helpers: `shepardRiser(startSec,endSec) → Sfx[]` (whooshes que pugen rate 0.8→2.2, vol .25→.6, cada cop més junts) · `accelClicks(startSec,count) → Sfx[]` (clicks que s'acceleren .16→.04 s i pugen de to).
- `<DeviceFrame error? seed? statusTime="9:41"|null overlay? overlayMix? style?>{pantalla}</DeviceFrame>`: smartphone centrat (cx540, cy850, 560×1140). `children` en coordenades `SCREEN` (516×1096, `position:absolute`). `error` 0..1 = shake + glitch cromàtic + franges. `overlay`+`overlayMix` (0..1) = crossfade a un node 1080×1920 (zoom-out del bucle). `<CalculatorUI display error? pressed? pressProg? seed? t? />` és una pantalla de calculadora llesta per dins (`display` amb "ERROR" → coral parpellejant); per a una app (ANC, velocímetre, radar) posa-hi el teu propi JSX.
- `<IsometricSlab x y w h d=30 color=C.violet opacity? stroke? />` (dins `<svg>`): bloc isomètric (xips, barreres, trossos).
- `<NeonWireframeCard x y w h color? title? subtitle? opacity? dash? scan? >{svg}</NeonWireframeCard>` (dins `<svg>`): targeta tècnica amb cantonades neó; `scan` 0..1 línia d'escaneig; fills en coordenades locals.
- `<CtaHeartAndFollow c likeTime followTime label="SEGUEIX-ME" />`: cor 3D rotatori amb batec (springs a `likeTime`) + botó `+ label` (a `followTime`, pulsació a +0.35 s). Posa'l al Bloc 5 en 1 línia, dins un `AbsoluteFill`.
- `<SeamlessLoopZoom c triggerTime frameZeroNode currentNode fadeS=0.28 startScale=2.3 flash=0.35 />`: a partir de `triggerTime` renderitza `currentNode` (últim bloc, 1080×1920) dins la pantalla d'un `DeviceFrame`, zoom-out vertiginós + flash blanc i crossfade a `frameZeroNode` (contingut de pantalla del fotograma 0, coords `SCREEN`). Retorna `null` abans de `triggerTime` → renderitza `currentNode` tu mateix fins llavors. Bucle perfecte: el fotograma final = fotograma 0 (el Bloc 1 ha de començar amb el mateix `DeviceFrame`/contingut sense shake).

### Càmera de món, morph i objectes (Fase B)
- `<WorldCamera cam={{x,y,z}}>{fills}</WorldCamera>`: llenç de món gran; els fills viuen en coordenades de món i la càmera `{x,y,z}` decideix què es veu. `camAt(t, keys, ease?)` interpola keyframes `{at, cam}` (zoom geomètric); `camSpeed(t, keys)` estima la velocitat.
- `<CameraDirector t={c.t} keys={[{at:0,cam:{x,y,z:1}}, …]} >{fills}</CameraDirector>`: director amb **motion blur automàtic** (`<Trail>`) quan el travelling supera `blurThreshold` (700 px/s). Ideal per substituir els blocs que es munten/desmunten amb `win`.
- `<SceneBridge c from to start duration=0.8 />`: crossfade amb escala i blur entre dos nodes (transformar en el lloc, no tallar). `morphAt(t,a,b,ease?)` dona el progrés 0→1.
- `idleFloat(c, amp=10, hz=0.6)`, `breathe(c, amp=0.02, hz=0.25)`, `parallax(c, depth=1, amp=20)`: moviment idle perquè res quedi congelat.
- `<Odometer c start value from? size? color? decimals? />`: comptador que roda amb spring.
- `<ChatThread c messages start perChar? gap? width? size? />`: fil de xat amb màquina d'escriure (`from: "me"|"them"`).
- `<NotificationStack c items start every? x? y? w? />`: notificacions apilades (`{icon?, title, body?}`).
- `<Cursor c keys={[{t,x,y,click?}]} size? color? />`: cursor amb trajectòria interpolada i ripple als clics.
- `<StatsPanel c start rows title? x? y? w? />`: panell de files `{label, value, color?}` amb entrada escalonada.
- `<Icon name="Bell" size? color? strokeWidth? />`: icona de `lucide-react` (registre intern). `MIN_LABEL_PX = 46` és la mida mínima per a etiquetes.
- `<Mascota c x? y? scale? state? delay? color? opacity? />`: cabra mallorquina procedimental **neó** (SVG, sense assets). És **opcional**: apareix quan el guió ho demana (hook/CTA) i pot no sortir mai. `state`: `"idle" | "speak" | "think" | "surprise" | "nod" | "deny"`.
- `<CabraMallorquina c x? y? scale? state? delay? opacity? facing? />`: mateix personatge en **estil realista** (perfil lateral, SVG procedimental, sense assets NI neó: pell crema, pedaques marrons, banyes i peülles, gradients i ombra suaus). Reutilitza els `state` de `Mascota` i anima el cap, les orelles (flick), la mandíbula (mastega) i els ulls (parpelleig), tot determinista en `c.t`. Preferir-lo quan es vulgui un toc càlid/quotidià en lloc de l'estètica neó.
- `<Avatar2D c kind? state? facing? x? y? scale? color? skin? opacity? delay? />`: col·lecció d'avatars 2D procedimentals (SVG pur, cap asset ni anatomia fotorrealista). `kind`: `"home" | "dona" | "nen" | "nena" | "socorrista"` (extensible via `AVATAR_PROFILE`; el socorrista porta gorra coral). `state`: `"idle" | "walk" | "swim" | "drown" | "panic" | "point" | "wave" | "think" | "speak"`. `facing`: `"left" | "right"`. Animació SEMPRE determinista en funció de `c.t` (sense `Math.random`): cames/braços bateguen, `walk` alterna cames, `swim` braços en bracet, `drown` cap submergit + bombolles, `panic` sacseig, `point` braç estès, `wave` mà que saluda, `think` mà a la barbeta, `speak` boca animada. `x,y` = centre en px del llenç. `color` = roba (`C.*`), `skin` = to de pell.

### Altres exports i compatibilitat
`Vignette`, `normalize(s)`, `stripAccents(s)`, `SUBTITLE_FIXES`, `findTime`, `findNthTime`, `KeywordChip`, `MIN_LABEL_PX`, `Icon`, `WorldCamera`, `CameraDirector`, `camAt`, `camSpeed`, `SceneBridge`, `morphAt`, `idleFloat`, `breathe`, `parallax`, `Odometer`, `ChatThread`, `NotificationStack`, `Cursor`, `StatsPanel`, `Mascota`, `CabraMallorquina`, `Avatar2D` (i el tipus `AvatarKind`/`AvatarState`), `SafeOverlay`, `LAYOUT` (de `src/lib/safe.ts`). Compatibilitat antiga (`components/ReelLayout`): `ReelLayout`, `findWordTime`, `COLORS`, `SAFE`, `SUBTITLE_BAR_HEIGHT`, `SfxTrigger` — **no usar en vídeos nous**.

### Receptes ràpides
- Bloc visible només dins d'un interval: `const a = win(c.t, K.x, K.y, 0.2, 0.2); if (a <= 0) return null; <AbsoluteFill style={{opacity: a}}>…`.
- Aparició elàstica: `const s = sp(c, K.x); transform: scale(${0.7 + 0.3 * s})`.
- Gràfica de funció: `<svg><Glows/><path d={mathPath(view, (x,t)=>Math.sin(x*3-t*4), -4, 4, 300, c.t)} stroke={C.cyan} filter={fx().glow}/></svg>` i traç progressiu amb `evolvePath(prog, d)`.
- Càmera: `view = lerpView(V_A, V_B, prog(c.t, K.a, K.a+1.2, easeInOutCubic))`.
- Avatar 2D: `const a = win(c.t, K.x, K.y); if (a <= 0) return null;`
  `<Avatar2D c={c} kind="socorrista" state="point" facing="left" x={720} y={620} scale={1.1} color={C.coral} opacity={a} />`
  `<Avatar2D c={c} state={c.t >= K.recta ? "walk" : "drown"} x={300} y={900} scale={0.9} skin="#E8B98A" />`
- Tensió: `[...shepardRiser(K.pero, K.crash), ...accelClicks(K.micro, 10)]` dins `buildSfx`.

---
### FASE 3: Programació Visual i Previsualització a Studio (sense renderitzar)

> **Regla estricta de FASE 3:** En aquesta fase **NOMÉS** es programen els `.tsx` (`src/Root.tsx`, `src/Reel-{NOM}.tsx`) i tots els visuals, animacions, subtítols i SFX. **S'atura obligatòriament** abans de renderitzar perquè l'usuari pugui comprovar el resultat a `npx remotion studio` i proposar modificacions. Només un cop l'usuari doni el **vist i plau**, es passa a la **FASE 4**.

#### Pas 3.1: Preparar fitxer destí

Crear (o confirmar) `src/Reel-{NOM}.tsx` buit i obrir una sessió neta (`/new`) perquè no s'arrossegui context de vídeos antics.

#### Pas 3.2: Seqüència d'eines per evitar truncació d'output (obligatòria)

**PAS 1:** Actualitza `src/Root.tsx` registrant la composició `Reel-{NOM}`.

**PAS 2:** Amb `Write` a `src/Reel-{NOM}.tsx`: imports de `./lib/reelKit`, `KEY_SPEC`, `KEYWORDS`, `buildSfx`, helpers matemàtics i Blocs visuals 1 a 3 (els blocs "story" dins `StoryScene`, els "math" dins `MathScene`), deixant el marcador `// BLOCS_4_I_5_AQUI`.

**PAS 3:** Amb `Edit` reemplaça `// BLOCS_4_I_5_AQUI` pels Blocs 4 i 5 (Bloc 5 = `CabraCTA` + `CtaHeartAndFollow`/`SeamlessLoopZoom` segons el guió) i el component exportat amb `useReel` + `ReelStageV2`.

#### Pas 3.3: Verificació i parada per a visualització de l'usuari

1. Executa `npx tsc --noEmit` per confirmar que tots els `.tsx` compilen sense errors de TypeScript.
2. **Atura't** i indica a l'usuari que ja pot revisar la composició `Reel-{NOM}` executant:
   ```bash
   npx remotion studio
   ```
3. Si l'usuari proposa modificacions visuals, de sincronització o d'escenes, l'agent edita `src/Reel-{NOM}.tsx`, torna a validar amb `npx tsc --noEmit` i torna a aturar-se per a nova revisió a `npx remotion studio`.
4. **No avancis a la FASE 4** fins que l'usuari doni el vist i plau explícit.

#### Restriccions per a models agèntics:

- **PROHIBIT executar `remotion render`, `remotion still`, `mix_audio.py` o `qc.mjs` durant la FASE 3. Importa sempre `src/lib/reelKit.tsx` i dedica el 100% del codi de `src/Reel-{NOM}.tsx` a programar `KEY_SPEC`, `KEYWORDS`, `modeAt`, `buildSfx` i l'animació matemàtica pura dels Blocs 1 al 5.**
- PROHIBIT llegir `node_modules/*`, `public/*`, `src/MathReel.tsx`, `src/MathReelV2.tsx`, `src/ReelLimit10.tsx` i `src/components/*`: aquest manual és suficient.
- Única comanda de terminal permesa en la programació: `npx tsc --noEmit` per verificar el tipatge (i opcionalment `npx remotion studio` si es demana obrir la vista prèvia).
- El flux ha de seguir estrictament PAS 1 → PAS 2 → PAS 3 → `npx tsc --noEmit` → parada per a revisió a `npx remotion studio`. Si el fitxer supera 900 línies es talla l'output; objectiu 350-450.
- `KEY_SPEC` s'escriu a partir de `guions/guio_actual.md` i `guions/storyboard.json`: una entrada `[paraula_clau, buscar_des_de_s, fallback_s, ocurrència?]` per esdeveniment visual/SFX, en ordre cronològic. `ocurrència` distingeix paraules repetides.

#### Estàndard Visual de Simulació (Estil 3Blue1Brown Dark Neon):
- Prohibit fer aparèixer gràfiques o vectors de cop amb simple `opacity`. Tota corba, eix, vector o connexió ha de néixer animant el seu traç amb `evolvePath` (`@remotion/paths`) combinat amb `spring()`/`sp()`.
- Les etiquetes KaTeX o punts crítics que segueixen una funció s'han d'ancorar amb `getPointAtLength` per garantir precisió geomètrica a 60 fps.
- Moviments ràpids associats a `whoosh` → `<Trail>` de `@remotion/motion-blur`.
- **Escenes v2:** els blocs `look:"story"` es munten dins `StoryScene` (escenari a pantalla completa + `Character`/`Cabra`), els `look:"math"` dins `MathScene`. Mai usar marges centrats ni el HUD legacy en vídeos nous.

#### Referència de qualitat

`src/ReelLimit10.tsx` (1276 línies, autocontingut) és el patró de qualitat històric; el kit n'extreu tota la infraestructura. Els vídeos nous no l'han de llegir ni copiar.

---

### FASE 4: Renderitzat, Mescla d'Àudio i Entrega Final

**Comando disparador:** `"Vist i plau"` / `"Aprovat"` / `"Renderitza"` / `"Passem a la fase 4"` (només després que l'usuari hagi revisat el resultat a `npx remotion studio`).

1. **Render únic (sempre AMB subtítols):**
   ```bash
   npx remotion render src/index.ts Reel-{NOM} out/Reel-{NOM}.mp4 \
     --image-format=png --crf=16 --audio-bitrate=320k
   ```
2. **Dues entregues obligatòries amb `scripts/mix_audio.py`:**
   - Versió **AMB música** (`--music-vol 0.06` sempre):
     ```bash
     python3 scripts/mix_audio.py out/Reel-{NOM}.mp4 \
       --music public/music/intriga.wav --voice public/audio/veu.wav \
       --music-vol 0.06 --out out/Reel-{NOM}-FINAL.mp4
     ```
   - Versió **SENSE música**:
     ```bash
     python3 scripts/mix_audio.py out/Reel-{NOM}.mp4 --no-music \
       --out out/Reel-{NOM}-sense-musica.mp4
     ```
3. **Control de qualitat (QC) de totes dues versions:**
   ```bash
   node scripts/qc.mjs --video out/Reel-{NOM}-FINAL.mp4 --out out/Reel-{NOM}-qc.json
   node scripts/qc.mjs --video out/Reel-{NOM}-sense-musica.mp4 --out out/Reel-{NOM}-sense-musica-qc.json
   ```
4. **Entrega:** Lliurar a l'usuari els fitxers finals `out/Reel-{NOM}-FINAL.mp4` i `out/Reel-{NOM}-sense-musica.mp4` juntament amb el resum del QC.

---

### FASE 5: Publicació Programada a Xarxes Socials (TikTok Studio i Instagram)

**Comando disparador:** `"Publica-ho a les xarxes socials el [dia] a les [hora]"` (o indicant data/hora concreta per programar).

#### Pas 5.1: Proposta de descripció, hashtags i imatge de portada (aturada obligatòria per aprovació)

1. L'agent redacta una proposta de **descripció + hashtags** a partir de `guions/guio_actual.md`, seguint l'estil propi del compte **`@fentcomptes`** (català natural/balear, directe i proper):
   - **Ganxo (1 frase curta + 1-2 emojis):** pregunta o contrast fort del tema del vídeo.
   - **Explicació breu (2-3 frases + 1-2 emojis):** resum clar del concepte físic o matemàtic sense acadèmics innecessaris.
   - **CTA (`👇`):** convidar a seguir `@fentcomptes` per dominar la Física/Mates de la PAU a la primera (o etiquetar un amic).
   - **5 hashtags al final:** combinant `#FentComptes`, `#PAU` (mai `#PBAU`), `#Batxillerat`, `#Selectivitat`, matèria (`#Física` / `#Matematiques`, `#Ciència`) i tema específic o `#Mallorca` / `#cat`.
2. **Imatge de portada:** l'agent extreu o genera una **imatge de portada vertical (1080×1920)** que enganxi (un frame clau del vídeo o una composició de portada basada en el hook) i la desa com a `out/Reel-{NOM}-portada.png`.
3. **Atura't i mostra la proposta a l'usuari** (descripció + hashtags + ubicació **`Mallorca`** + imatge de portada) juntament amb el fitxer de vídeo que es pujarà (per defecte `out/Reel-{NOM}-FINAL.mp4`), la data i l'hora de programació. **No pugis ni programis res fins que l'usuari aprovi la descripció i la portada.**

#### Pas 5.2: Programació automàtica amb el subagent `browser`

Un cop l'usuari aprovi la descripció i la portada:
1. Prepara el vídeo i la portada per a la pujada copiant `out/Reel-{NOM}-FINAL.mp4` i `out/Reel-{NOM}-portada.png` a `<Artifact Directory Path>/browser_sandbox/uploads/`.
2. Delega al subagent **`browser`** (`Model: "flash"`) la programació a les dues plataformes:
   - **TikTok Studio (`https://www.tiktok.com/tiktokstudio/upload`):** pujar el vídeo, pujar la imatge de portada (`Edit cover` → `Upload cover`), enganxar la descripció aprovada, seleccionar la ubicació **`Mallorca`** al camp d'ubicació (*Location*), activar l'opció de **Programar** ("Schedule") amb el dia i hora indicats, i confirmar.
   - **Meta Business Suite / Instagram (`https://business.facebook.com/latest/reels_composer/?asset_id=1313426931850417&business_id=1357081269749256`):** assegurar que es publica al compte d'Instagram **`fentcomptes`**, pujar el vídeo, pujar la imatge de portada personalitzada (*Thumbnail* → *Upload image*), enganxar la descripció aprovada, afegir la ubicació **`Mallorca`** (*Location* → `Mallorca`), anar a *Share*, seleccionar **Programar** ("Schedule") amb el dia i hora indicats, i confirmar.
3. Si alguna sessió ha caducat o demana 2FA, aturar-se i avisar l'usuari perquè iniciï sessió al navegador i reprendre el subagent.
4. Confirmar a l'usuari que el vídeo ha quedat programat a **TikTok Studio** i a **Instagram** (amb ubicació **`Mallorca`**) per al dia i hora indicats.

---

## FASE A: QUALITAT VISUAL I ÀUDIO (IMPLEMENTADA; validació visual pendent al primer vídeo nou)

### Zones segures i layout
- Font única: `src/lib/safe.ts` (`PLATFORM_SAFE`, `LAYOUT`).
- **Layout global (opció A):** els vídeos antics queden congelats; si es re-renderitzen, poden canviar. Els vídeos nous usen aquest layout sense mode legacy.
- Superior `220 px`; inferior `420 px`; laterals `60 px`.
- HUD `LAYOUT.hudTop = 240`; `FormulaBox` `LAYOUT.formulaTop = 340`.
- Subtítols `LAYOUT.captionTop = 1280` a `captionBottom = 1480` (alt 200); mode alternatiu `LAYOUT.captionTopAlt = 240` amb `captionPosition="top"`.
- `PLOT.bottom = 1240` per no trepitjar els subtítols.
- `SafeOverlay` + prop `safeOverlay` per revisar zones; no deixar activa al render final.
- `tokens.SAFE` i `SUBTITLE_BAR_HEIGHT` són llegacy per als vídeos antics.

### Tipografia i subtítols
- `src/fonts.ts` carrega Inter i JetBrains Mono amb `@remotion/google-fonts` (importat a `src/index.ts`).
- Els subtítols fan xip amber per paraula clau i mantenen 68 px.
- `showSubtitles: false` permet render de neteja sense subtítols; `captionPosition: "top" | "bottom"` decideix la posició de la barra i, a `top`, oculta el HUD.

### Música i mescla
- Loops CC0 a `public/music/` (`curious`, `tense`, `triumphant`), generats per `scripts/generate_music.py`.
- `scripts/mix_audio.py` fa sidechain ducking amb la veu, `amix`, `loudnorm` a `-14 LUFS` / `-1.5 dBTP` / `LRA 11` i mux amb `-c:v copy`.
- `scripts/mix_audio.sh` és el wrapper.

### QC i validació
- `node scripts/qc.mjs --video out/X-FINAL.mp4 --out out/X-qc.json`: resolució, fps, durada vs. última paraula, negres reals, silencis, loudness, SFX i que cada clau del storyboard caigui en una paraula real. `--stills` extreu captures als moments de les claus.
- `npm run validate:storyboard`: esquema, voces exactas y keywords de SFX contra `guio_actual.md`.
- `npm run validate:alignment`: exactitud guió↔Whisper i SFX; si falta o no coincideix el `storyboard.json`, cau a `guions/guio_actual.md` (`--from-script` força aquest mode i només valida la veu).
- `scripts/preview.sh <Composition> [frames]`: preview ràpid a mitja escala (0-479 per defecte).
- `scripts/deliver.sh <Composition> [nom] [veu] [música]`: **legacy**, renderitza també una versió sense subtítols. No usar-lo: renderitza sempre amb subtítols i entrega dues versions (amb música i sense) amb `mix_audio.py` (veure "Renderizar y entregar").

### Veu
- La veu pròpia és la marca; `scripts/transcribe.py` (Whisper `large-v3`) dona els timestamps.
- TTS (ElevenLabs) queda **opcional i no actiu**: `@remotion/elevenlabs` és disponible al `node_modules`, però no s'ha d'usar per defecte.

### Render
- **Subtítols sempre ON:** prohibit renderitzar amb `showSubtitles: false` o generar `-sin-subs`.
- **Dues entregues sempre:** `-FINAL.mp4` (amb música) i `-sense-musica.mp4` (sense música), totes dues amb subtítols.
- `mix_audio.py`: `--music` + **`--music-vol 0.06` sempre** (és també el valor per defecte del script; mai 0.18 ni el volum de les primeres versions), o `--no-music` per a la versió sense música.
- `remotion.config.ts`: PNG, CRF 16, 320 kbps, `yuv420p`.
- `transcribe.py`: model per defecte `large-v3` (usar `--model medium` per anar ràpid).
- `VIDEO.maxSeconds = 80` (ideal 45-60).
- `COMO-REHACERLO.md`: guia pas a pas per a l'usuari.
