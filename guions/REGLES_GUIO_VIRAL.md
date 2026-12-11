# ARQUITECTURA ESTRICTA DE GUIONES VIRALES (TIKTOK / REELS CIENTÍFICOS)

Todo guion generado en `guions/guio_actual.md` DEBE cumplir estas reglas sin excepción:

## 1. LAS 5 PROHIBICIONES MORTALES (ANTI-CLASE)
1. **PROHIBIDO saludar:** Nunca empieces con "Bon dia", "Hola", "Benvinguts" ni "Avui parlarem de...".
2. **PROHIBIDO nombrar el concepto matemático en los primeros 10 segundos:** El concepto matemático/físico es la REVELACIÓN secreta a mitad del vídeo, nunca el título inicial.
3. **PROHIBIDO recitar pasos de libro de texto:** Nunca digas "El primer pas és...", "L'element (1,1)...", "Després fem...". Describe acciones físicas y visuales ("Aquesta fila es tomba, xoca contra la columna i... bum").
4. **PROHIBIDO usar conectores planos ("I llavors", "Després"):** Usa la técnica narrativa **PERÒ / PER TANT (But / Therefore)**. Cada bloque debe introducir una complicación ("Però hi ha un problema...") o una consecuencia sorprendente ("I és per això que...").
5. **PROHIBIDO el catalán robótico o mezclado:** Usa un catalán genuino, oral, ágil y natural ("matrius", "files", "columnes", "píxels", "girar", "aixafar"), con frases de máximo 12 palabras.

## 2. ESTRUCTURA DE RETENCIÓN AL SEGUNDO (40-50s / ~130 palabras)

- **[00:00 - 00:03] EL HOOK COTIDIANO + CONTRADICCIÓN (Scroll-Stopper):**
  Empieza con una situación cotidiana extrema que el espectador vive cada día (mover la cámara en un videojuego, hacerse un selfie, frenar un coche, escuchar Spotify) seguida de un dato imposible de ignorar.
  *Fórmula:* "Cada cop que [acción cotidiana], el teu mòbil ha de [reto absurdo] en menys d'un mil·lisegon."

- **[00:03 - 00:12] LA TENSIÓN (El Problema Imposible):**
  Explica por qué hacerlo "a lo bruto" (punto por punto, uno a uno) sería un desastre o colapsaría el sistema. Abre la pregunta en la mente del espectador: *¿Cómo demonios lo hacen entonces?*

- **[00:12 - 00:25] EL GIRO SECRETO (Entra la Física/Matemática como un Truco):**
  Presenta la herramienta matemática no como una obligación escolar, sino como un "hack" o superpoder visual. Aquí es donde la animación brilla (las filas se mueven, los planos giran, el espacio se deforma).

- **[00:25 - 00:38] EL CLÍMAX VISUAL (El "Aha! Moment"):**
  Muestra la consecuencia más loca de esa propiedad (ej. que el orden cambia el destino: girar y saltar no te lleva al mismo sitio que saltar y girar, $A \cdot B \neq B \cdot A$).

- **[00:38 - 00:45] EL BUCLE INFINITO (Seamless Loop):**
  Cierra con un golpe de efecto rápido cuya última frase conecte gramaticalmente o temáticamente con el primer segundo del vídeo.

## 3. PLANTILLA DE EJEMPLO OBLIGATORIA (FEW-SHOT REFERENCE)
Usa siempre este nivel de ritmo, tono y formato de bloques sincronizados:

### Ejemplo de Guion Nivel Viral (Tema: Multiplicación de Matrices)
- **[00:00 - 00:03] HOOK**
  - **VOZ:** Cada cop que gires la càmera en un videojoc, la teva pantalla t'està enganyant.
  - **[VISUAL]:** Escena "story" a pantalla completa: escenari `room-night`. Personatge `estudiant` (framing `full`) amb expressió `shocked` → `surprised`, estat `point`, sembla que parla (lip-sync) mentre al fons l'ordinador descompon el món 3D en una nube de puntos luminosos $(x, y, z)$.
  - **[SFX]:** `impact.wav` + `whoosh.wav`

- **[00:03 - 00:11] EL PROBLEMA (PERÒ...)**
  - **VOZ:** Per moure aquest món 3D, l'ordinador ha de recalcular la posició de milions de punts seixanta cops per segon. **Però** si ho fes punt per punt, la teva consola es fondria a l'instant.
  - **[VISUAL]:** Un contador en esquina sube frenéticamente a `60,000,000 pts/s` mientras los puntos intentan moverse uno a uno y salta una alerta térmica roja.
  - **[SFX]:** `click.wav` (rápido) + `alert.wav`

- **[00:11 - 00:24] EL TRUCO SECRETO (PER TANT...)**
  - **VOZ:** **Per tant**, els físics i programadors fan servir una trampa: empaqueten tot l'espai dins d'una caixa de números anomenada matriu. En lloc de moure cada punt, agafen una fila sencera, la tomben i la fan xocar contra una columna.
  - **[VISUAL]:** Los puntos se ordenan de golpe en una matriz neón `#00F5D4`. La fila superior se despega con física elástica (`spring`), gira 90 grados en el aire y se desliza sobre la columna de otra matriz, iluminando los productos al chocar.
  - **[SFX]:** `whoosh.wav` + `pop.wav` (en cada choque de números)

- **[00:24 - 00:36] EL TWIST (EL MISTERIO DEL ORDEN)**
  - **VOZ:** Amb un sol cop sec, tot l'espai es gira, s'estira o es mou de cop. **Però** vigila amb una cosa: aquí l'ordre ho canvia tot. No és el mateix avançar i després girar... que girar i després avançar.
  - **[VISUAL]:** Pantalla dividida o doble simulación 3D: a la izquierda ($A \times B$) el objeto avanza y gira acabando en un punto verde; a la derecha ($B \times A$) gira primero y avanza acabando en un precipicio rojo. Aparece brillando $A \cdot B \neq B \cdot A$.
  - **[SFX]:** `whoosh.wav` + `alert.wav`

- **[00:36 - 00:42] CIERRE EN BUCLE**
  - **VOZ:** Un simple canvi d'ordre i el teu personatge apareix a l'altra punta del mapa. I tot això passa en silenci...
  - **[VISUAL]:** La matriz se pliega a toda velocidad formando de nuevo el ojo de la cámara del videojuego del segundo 0, dejando el bucle perfecto con "Cada cop que gires la càmera...".
  - **[SFX]:** `impact.wav`

## 4. EL FORMATO `[VISUAL]` CON PERSONAJE, EXPRESIÓN Y ESCENARIO (ESTÉTICA V2)

Cada bloque con personaje debe declarar **qué personaje, qué expresión y en qué escenario** aparece, para que la Fase 3 lo munte directamente contra el catálogo `src/lib/v2/catalog.ts`. Formato:

```
[VISUAL]: Escenario "classroom" a pantalla completa. Personatge "estudiant" (framing "full")
          amb expressió "surprised" → "confused" (canvia a mig bloc), estat "point".
```

Reglas:
- **Escenas "story" a pantalla completa:** un `backdrop` (escenari) que cobre TOTA la pantalla + personatges grans. **Prohibido** describir escenas "flotando en el centro con márgenes": el estilo v2 llena el lienzo (1080×1920).
- **Personajes cartoon planos** con contorno `#2A1A12`: parece que hablan (lip-sync con la voz), parpadean, respiran y hacen expresiones que cambian cada 1-2 s.
- **Especifica SIEMPRE:** `backdrop` (escenari), `characters` (`kind`, `framing` = `full`|`bust`|`face`, `expressions`, `states`, `role`) y, si hay objetos grandes, `props`.
- **Catálogo de nombres válidos** (consulta `src/lib/v2/catalog.ts` antes de escribir):
  - Arquetipos `CHARACTER_KINDS`: `estudiant`, `obrer`, `policia`, `cientific`, `enginyer`, `metge`, `xef`, `avi`, `avia`, `nen`, `nena`, `esportista`, `socorrista`, `home`, `dona`.
  - Expresiones `EXPRESSIONS`: `neutral`, `happy`, `smug`, `laugh`, `surprised`, `shocked`, `scared`, `angry`, `sad`, `thinking`, `confused`, `skeptical`, `wink`, `determined`, `proud`, `mischief`.
  - Estados `BODY_STATES`: `idle`, `speak`, `walk`, `point`, `wave`, `think`, `shrug`, `facepalm`, `celebrate`, `type`, `sit`, `lookPhone`, `panic`, `cross`, `swim`, `drown`.
  - Escenarios `BACKDROP_KINDS`: `room-night`, `city-night`, `city-day`, `office`, `classroom`, `kitchen`, `beach`, `pool`, `sea`, `sky`, `street`, `lab`, `hospital`, `construction`, `mallorca`, `space`, `studio`.
  - Props `PROP_KINDS`: `phone`, `laptop`, `desk`, `glass`, `pot`, `calculator`, `whiteboard`, `clock`, `car`, `ball`, `ladder`, `sign`, `money`, `fire`, `bulb`, `book`, `coffee`.
- Si un personaje/escenario/prop/expresión/estado/gesto que necesitas **no existe en el catálogo**, decláralo en el storyboard como `"nous"` (el validador `assets:check` lo detectará y se implementará en la Fase 3).

## 5. LA CABRA (MASCOTA) — TAMBIÉN NARRADORA DE LAS MATES

- **La cabra puede ser narradora/explicadora de la parte matemática**, no solo un accesorio del hook o el CTA. Cuando expliques el giro matemático (el "truco secreto"), la cabra puede aparecer desde una esquina (`rol: "explica"` o `"narradora"`), señalando el gráfico mientras tú pones la voz.
- Roles posibles (`mascota.rol` / `scene.cabra.rol`): `"narradora"`, `"explica"`, `"hook"`, `"cta"`, `"cap"`.
- Gestos `CABRA_GESTURES`: `idle`, `explain`, `point`, `count`, `thumbsUp`, `facepalm`, `shrug`, `celebrate`, `chalk`, `wave`, `think`.
- **CabraCTA** es el cierre final opcional: la cabra entra corriendo, se acerca a primer plano, habla, guiña el ojo y señala el botón `SEGUEIX-ME`.
- Es **opcional**: el agente la propone en `mascota` y `scene.cabra`, nunca la impone. Puede no aparecer en absoluto.

## 6. DATOS DUDOSOS Y RECURSOS
- **`[COMPROBAR]`:** Marca así cualquier cifra, nombre propio, fuente o afirmación que no puedas verificar con seguridad. El usuario la revisará antes de grabar. Nunca inventes un dato para que suene mejor.
- **SFX disponibles (suaves, con ducking):** `pop`, `whoosh`, `click`, `impact`, `alert`, `keyboard`, `swipe` (banco original `public/sfx/`; los vídeos nuevos usan `public/sfx/soft/` con `SFX_MASTER=0.4` y ducking bajo la voz).
