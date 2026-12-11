# REEL-GTA6-CABELL-PART3: LA FÍSICA DEL CABELL AL GTA 6, LLEI DE HOOKE I ESMORTEÏMENT (v2)

> Veu real gravada per l'usuari (`public/audio/veu.wav`, 23 pauses silencioses i clics finals eliminats → durada neta **87,02 s**, transcripció alineada al 100% amb `apply_transcript.py`). Estètica v2 a pantalla completa 1080×1920 combinada amb clips reals de **tràilers i gameplay de GTA 6**, GTA clàssics (`Vice City 2002` / `San Andreas 2004`) i simulacions físiques vectorials neó (`@remotion/paths`, `@remotion/shapes`, `@remotion/motion-blur`, KaTeX) sobreposades directament damunt dels clips. Tancament en bucle perfecte cap al segon 0.

## PRINCIPIS DE REALITZACIÓ, RETALL EXACTE DE CLIPS (`public/media/gta6/`) I SIMULACIONS SOBREPOSADES

> **REGLA ESTRICTA DE SINCRONITZACIÓ VISUAL:** En cada segon del vídeo s'ha de veure en pantalla **exactament** l'acció o concepte que la veu està pronunciant en aquell instant. Queda prohibit mostrar fotogrames residuals d'altres plans (per exemple, s'usa `clip_hair_rooftop_clean.mp4` —retallat al fotograma exacte `37,40s..39,75s` del Tràiler 1, sense cap fotograma del pont dels Keys—).

- **Catàleg de clips verificats i trams exactes (`startFromS` → `clipEndS`):**
  1. **`gameplay_police_on_foot_sight.mp4` (`11,00 s`, 60 fps):**
     - `startFromS: 2.00` → `clipEndS: 5.50` (`objectPosition: "50% 45%"`): en Jason apunta i dispara amb pistola contra un cotxe patrulla al mig del carrer. S'usa a **P1 (`0,00–3,55 s`)** mentre la veu diu *"no és cap tiroteig"* (amb segell vermell `✕ NO ÉS CAP TIROTEIG`).
     - `startFromS: 0.00` → `clipEndS: 5.20` (`objectPosition: "50% 45%"`): en Jason corre davant dels policies que el detecten a peu. S'usa a **P13 (`75,24–80,50 s`)** mentre la veu diu *"la policia del joc per saber si t'ha vist"*.
  2. **`clip_hair_rooftop_clean.mp4` (`2,35 s`, 30 fps · 100% net sense pont):**
     - `startFromS: 0.00` → `clipEndS: 1.55` (`objectPosition: "50% 34%"`, `scale: 1.14`): la noia en biquini al terrat de Vice City gira el cap i llança la cabellera rossa a càmera lenta. S'usa a **P1 (`3,55–6,27 s`)** just quan la veu diu *"és com es mou aquest cabell"*, i a **P15 (`85,55–87,02 s`)** per tancar el bucle.
     - `startFromS: 0.85` → `clipEndS: 2.35` (`objectPosition: "50% 36%"`, `scale: 1.14`): el tram final del gir on la cabellera cau i **s'atura suaument sobre les espatlles**. S'usa a **P12 (`71,80–75,24 s`)** just quan la veu diu *"fins que el cabell s'atura suaument sobre les espatlles"*.
  3. **`clip_hair_prison_lucia.mp4` (`3,45 s`, 30 fps · retall exacte `5,45s..8,90s` del Tràiler 1):**
     - `startFromS: 0.20` → `clipEndS: 3.30` (`objectPosition: "48% 34%"`, `scale: 1.12`): la Lucia es gira a contrallum davant la finestra i es veu cada floc i pèl individual il·luminat pel sol. S'usa a **P2 (`6,27–10,10 s`)**.
  4. **`gameplay_hair_salon_lucia.mp4` (`17,00 s`, 30 fps):**
     - **Tram A (`startFromS: 0.80` → `clipEndS: 4.50`, `objectPosition: "50% 34%"`):** primer pla frontal de la Lucia amb cabellera llarga solta movent el cap a la perruqueria. S'usa a **P3 (`10,10–13,10 s`, *"aquí no hi ha cap animació gravada"*)**.
     - **Tram B (`startFromS: 9.00` → `clipEndS: 12.00`, `objectPosition: "50% 34%"`):** la Lucia amb semirecollit ondulat (`WAVY TOPKNOT`) gira el cap de costat a costat. S'usa a **P3 (`13,10–17,23 s`, *"aquesta cabellera són milers de molles invisibles"*)** amb una **malla de molles helicoïdals neó cian/violeta sobreposada damunt del seu cabell**.
     - **Tram C (`startFromS: 12.30` → `clipEndS: 16.80`, `objectPosition: "50% 34%"`):** la Lucia amb cua alta (`WAVY PONYTAIL`) gira el cap d'esquerra a dreta i la cua oscil·la per trams. S'usa a **P6 (`31,11–39,29 s`, *"divideix cada floc de cabell en desenes de petits segments units per molles"*)** i a l'inici de **P8 (`45,14–47,45 s`, *"Quan el personatge gira el cap"*)**.
  5. **`clip_hair_mud_girl.mp4` (`2,18 s`, 30 fps · retall exacte `55,02s..57,20s` del Tràiler 1):**
     - `startFromS: 0.00` → `clipEndS: 2.15` (`objectPosition: "50% 34%"`, `scale: 1.15`): la noia de les dues cues al *Thrillbilly Mud Club* sacseja el cap i les cues reboten amunt i avall. S'usa a **P4 (`17,23–24,08 s`)**, **P9 (`53,72–58,81 s`)** i en bucle ping-pong ràpid a **P10 (`58,81–64,50 s`, *"el cabell es quedaria botant amunt i avall fins a l'infinit"*)**.
  6. **`clip_old_gta_vice_city_2002_water.mp4` i `clip_old_gta_san_andreas_2004_water.mp4`:**
     - `Vice City 2002` (`startFromS: 1.00` → `clipEndS: 3.80`, `objectPosition: "50% 30%"`, `scale: 1.65`): zoom tancat al cap i nuca d'en Tommy Vercetti corrent pel moll, on el cabell és un bloc poligonal 100% rígid que no es mou gens, amb un **casc de Playmobil taronja vectorial sobreposat** a **P5 (`24,08–27,60 s`, *"el cabell era un bloc rígid com un casc de Playmobil"*)**.
     - `San Andreas 2004` (`startFromS: 1.00` → `clipEndS: 4.00`, `objectPosition: "50% 28%"`, `scale: 1.60`): zoom al cap d'en CJ amb comptador `100.000 PÈLS A MÀ = IMPOSSIBLE` a **P5 (`27,60–31,11 s`)**.
  7. **`clip_hair_convertible_wind.mp4` (`2,20 s`, 30 fps):**
     - `startFromS: 0.00` → `clipEndS: 2.20` (`objectPosition: "38% 36%"`, `scale: 1.18`, velocitat `0.70x` en bucle fluid): la noia del vestit verd dreta al descapotable vermell a l'autopista de nit amb la cua rossa onejant al vent. S'usa a **P8 (`47,45–53,72 s`)** just des del moment en què la veu diu *"o va en un descapotable"*, amb la **cadena de 6 nusos i molles sobreposada damunt de la seva cua** mentre l'ona de tensió viatja del `Nus 1` (arrel) al `Nus 6` (punta).
  8. **`gameplay_police_behind_wall.mp4` (`10,00 s`, 60 fps) i `gameplay_police_car_chase.mp4` (`10,00 s`, 60 fps):**
     - `gameplay_police_behind_wall.mp4` (`startFromS: 5.50` → `clipEndS: 9.50`, `objectPosition: "50% 48%"`): el cotxe policial queda bloquejat per un obstacle/mur. S'usa a **P13 (`80,50–83,64 s`, *"o si estàs amagat darrere seu"*)** amb el vector de visió tallat per un mur (`OCLUSIÓ · DARRERE SEU`).
     - `gameplay_police_car_chase.mp4` (`startFromS: 0.00` → `clipEndS: 2.50`): persecució policial de fons per al CTA de **P14 (`83,64–85,55 s`)**.

- **`[COMPROBAR]`:** expressió vectorial de la Llei de Hooke $F_e = -k \cdot \Delta x$ i de l'oscil·lador harmònic amb esmorteïment viscós $F_{\text{total}} = -k \cdot \Delta x - b \cdot v$ (notació estàndard de Física de 2n de Batxillerat / PAU).

---

## BLOC 1: HOOK DEL CABELL + MISTERI DE LES MOLLES [P1 - P4 · 00:00,00 - 00:23,55]

### P1 · 0,00–6,15
- **VEU:** "L'escena que va deixar mig món amb la boca oberta al GTA 6 no és cap tiroteig: és com es mou aquest cabell."
- **[VISUAL]:** Doble tall sincronitzat al mil·lisegon:
  1) **`0,00–4,20 s` (*"L'escena que va deixar mig món amb la boca oberta al GTA 6 no és cap tiroteig"*):** pantalla completa `9:16` amb `gameplay_police_on_foot_sight.mp4` (`startFromS: 2.00`, `clipEndS: 5.50`, `objectPosition: "50% 45%"`) on el jugador apunta i dispara amb pistola contra un cotxe de policia; exactament a *"tiroteig"* (`3,64 s`), cau amb `spring` un segell vermell neó `✕ NO ÉS CAP TIROTEIG` que ratlla l'escena.
  2) **`4,20–6,15 s` (*"és com es mou aquest cabell."*):** tall sec instantani a `clip_hair_rooftop_clean.mp4` (`startFromS: 0.00`, `clipEndS: 1.85`, `objectPosition: "50% 34%"`, `scale: 1.14`, 100% net sense pont) just quan la noia del biquini al terrat gira el cap i la seva cabellera rossa vola a càmera lenta; s'encén un reticle d'escàner cian `#00F5D4` que ressegueix l'arc del cabell (`FÍSICA EN TEMPS REAL · 60 FPS`).
- **[SFX]:** `alert.wav` a *tiroteig*, `whoosh.wav` a *mou*, `impact.wav` a *cabell*

### P2 · 6,15–10,04
- **VEU:** "I el secret és la fórmula més famosa de Física de Batxillerat."
- **[VISUAL]:** Pantalla completa amb `clip_hair_prison_lucia.mp4` (`startFromS: 0.25`, `clipEndS: 3.30`, `objectPosition: "48% 34%"`, `scale: 1.12`) on la Lucia es gira a contrallum davant la finestra i es veuen centenars de cabells individuals brillant al sol. Damunt de la seva cua s'il·luminen línies vectorials de força cian `#00F5D4`, i a *"fórmula"* / *"Batxillerat"* entra des de baix el prop `examen` (`PAU · FÍSICA 2n BATXILLERAT`) amb la targeta brillant `LA FÓRMULA MÉS FAMOSA DE BATXILLERAT`.
- **[SFX]:** `pop.wav` a *secret*, `click.wav` a *fórmula*, `impact.wav` a *Batxillerat*

### P3 · 10,04–17,08
- **VEU:** "El més fort és que aquí no hi ha cap animació gravada: per la teva consola, aquesta cabellera són milers de molles invisibles."
- **[VISUAL]:** Doble fase sobre `gameplay_hair_salon_lucia.mp4` a pantalla completa (`objectPosition: "50% 34%"`, `scale: 1.15`):
  1) **`10,04–12,72 s` (*"El més fort és que aquí no hi ha cap animació gravada"*):** tram `startFromS: 0.80` → `clipEndS: 3.80` (la Lucia amb cabellera llarga solta movent el cap a la perruqueria) amb un panell HUD superior que mostra una barra de *timeline* d'animació tradicional buida i ratllada en vermell (`✕ ANIMACIÓ GRAVADA: 0 FRAMES`).
  2) **`12,72–17,08 s` (*"per la teva consola, aquesta cabellera són milers de molles invisibles."*):** tram `startFromS: 9.00` → `clipEndS: 13.10` (la Lucia gira el cap amb semirecollit ondulat). Una línia d'escàner làser vertical travessa la seva cabellera d'esquerra a dreta i **sobreescriu damunt dels seus flocs de cabell reals una xarxa de 12 cadenes de molles helicoïdals en ziga-zaga (`evolvePath` `#00F5D4` i `#8B5CF6`) amb nodes de massa lluminosos** que s'estiren i es contrauen seguint el cap de la Lucia, mentre a baix apareix el prop `consola` calculant `100.000 MOLLES INVISIBLES`.
- **[SFX]:** `alert.wav` a *gravada*, `keyboard.wav` a *consola*, `pop.wav` a *molles*

### P4 · 17,08–23,55
- **VEU:** "Però si només hi apliquessis la fórmula de la molla tal com la fem a classe, passaria un desastre amb el cabell que t'explic al final."
- **[VISUAL]:** Escena `StoryScene` (`look: "story"`, escenari `classroom` a pantalla completa). A la part superior de la pissarra, finestra HUD gegant amb `clip_hair_mud_girl.mp4` (`startFromS: 0.10`, `clipEndS: 2.15`, `objectPosition: "50% 34%"`) on les dues cues de la noia reboten amb molles vermelles `#FF3B5C` sobreposades que s'estiren fora de control i el rètol parpellejant `⚠️ DESASTRE FÍSIC AMB EL CABELL`. A sota, personatge `estudiant` (`framing: "full"`, `expressions: ["surprised", "confused", "shocked"]`, `states: ["think", "point"]`, rol `alumne`) amb els props `examen` i `whiteboard`, assenyalant la pissarra amb l'etiqueta `EL DESASTRE → T'HO EXPLIC AL FINAL`.
- **[SFX]:** `click.wav` a *fórmula*, `alert.wav` a *desastre*

---

## BLOC 2: CASC DE PLAYMOBIL VS. CADENA DE MOLLES I LLEI DE HOOKE [P5 - P8 · 00:23,55 - 00:52,44]

### P5 · 23,55–30,13
- **VEU:** "Als jocs antics, el cabell era un bloc rígid com un casc de Playmobil perquè animar 100.000 pèls a mà és impossible."
- **[VISUAL]:** Doble tall comparatiu amb zoom directe al cap dels personatges clàssics:
  1) **`23,55–26,72 s` (*"Als jocs antics, el cabell era un bloc rígid com un casc de Playmobil"*):** `clip_old_gta_vice_city_2002_water.mp4` (`startFromS: 1.00`, `clipEndS: 3.80`, `objectPosition: "50% 30%"`, `scale: 1.65`, enquadrament tancat al cap d'en Tommy Vercetti corrent). Damunt del seu cabell poligonal estàtic baixa i s'encaixa amb so de plàstic un **casc de Playmobil rígid d'una sola peça (`1 BLOC RÍGID · 0 MOLLES`)** dibuixat en SVG vectorial àmbar `#F59E0B` que no es deforma gens encara que el personatge corri.
  2) **`26,72–30,13 s` (*"perquè animar 100.000 pèls a mà és impossible."*):** a l'esquerra es manté el cap rígid de `clip_old_gta_san_andreas_2004_water.mp4` (`startFromS: 1.00`, `clipEndS: 4.00`, `objectPosition: "50% 28%"`, `scale: 1.60`) i a la dreta un comptador `Odometer` es dispara fins a `100.000 PÈLS` mentre el prop `consola` treu fum i espurnes (`fire`) sota el segell vermell `ANIMAR A MÀ = IMPOSSIBLE`.
- **[SFX]:** `pop.wav` a *Playmobil*, `click.wav` a *100.000*, `alert.wav` a *impossible*

### P6 · 30,13–38,35
- **VEU:** "Per tant, el motor de GTA 6 divideix cada floc de cabell en desenes de petits segments units per molles i aplica la llei de Hooke en temps real."
- **[VISUAL]:** Pantalla completa amb `gameplay_hair_salon_lucia.mp4` (`startFromS: 12.30`, `clipEndS: 16.90`, `objectPosition: "50% 34%"`, `scale: 1.16`, on la Lucia porta la cua alta `WAVY PONYTAIL` i gira el cap a esquerra i dreta fent oscil·lar la cua). **Sobreposat directament damunt de la cua de la Lucia** i ampliat al lateral dret en una lupa vectorial neó (`MathScene` HUD), un floc de cabell es divideix progressivament amb `evolvePath` en **$N = 8$ petits segments rígids units per 7 molles helicoïdals (`#00F5D4` i `#8B5CF6`) i 8 nodes de massa ($m_1 \dots m_8$)**. A *"llei de Hooke en temps real"* s'encén la insígnia `MOTOR RAGE · LLEI DE HOOKE (60 FPS)` i `CabraExplica` (`rol: "explica"`, gestos `point`, `explain`) assenyala els segments de la cua.
- **[SFX]:** `swipe.wav` a *divideix*, `pop.wav` a *molles*, `impact.wav` a *Hooke*

### P7 · 38,35–43,87
- **VEU:** "Segons la llei de Hooke, la força elàstica és igual a menys la constant de rigidesa multiplicada per l'estirament."
- **[VISUAL]:** Escena `MathScene` (`look: "math"`, fons tècnic `#07090E` amb `clip_hair_rooftop_clean.mp4` enfosquit al `20%` d'opacitat de fons per mantenir la referència visual del cabell) + `CabraExplica` (`rol: "explica"`, gestos `chalk`, `explain`, `point`). Al centre es construeix peça a peça en KaTeX gegant la fórmula de la **Llei de Hooke** sincronitzada amb la veu:
  $$F_e = -k \cdot \Delta x$$
  - A *"força elàstica"* (`39,47 s`): s'encén $F_e$ en cian `#00F5D4` i apareix el vector força restauradora apuntant cap amunt.
  - A *"menys la constant de rigidesa"* (`41,63 s`): s'encén $-k$ en àmbar `#F59E0B` amb l'etiqueta `k = rigidesa de la molla (signe − = força restauradora)`.
  - A *"multiplicada per l'estirament"* (`43,09 s`): s'encén $\cdot\,\Delta x$ en violeta `#8B5CF6` mentre a sota una molla vectorial subjectada a l'arrel del cabell s'estira cap avall una distància $\Delta x = x - x_0$ i la fletxa $F_e$ tira amb força proporcional per retornar-la a l'equilibri.
- **[SFX]:** `pop.wav` a *força*, `click.wav` a *rigidesa*, `whoosh.wav` a *estirament*

### P8 · 43,87–52,44
- **VEU:** "Quan el personatge gira el cap o va en un descapotable, el primer nus s'estira, estira la molla del següent i la tensió viatja de dalt a baix de la cabellera creant aquest moviment natural."
- **[VISUAL]:** Sincronització exacta amb les dues accions que diu la veu + simulació de cadena de molles sobreposada damunt del vídeo:
  1) **`43,87–45,20 s` (*"Quan el personatge gira el cap"*):** es mostra `gameplay_hair_salon_lucia.mp4` (`startFromS: 14.20`, `clipEndS: 16.50`, `objectPosition: "50% 34%"`, `scale: 1.16`, l'instant exacte en què la Lucia gira el cap de perfil cap a càmera i la cua reacciona amb retard).
  2) **`45,20–52,44 s` (*"o va en un descapotable, el primer nus s'estira, estira la molla del següent i la tensió viatja de dalt a baix de la cabellera creant aquest moviment natural."*):** tall exacte a `clip_hair_convertible_wind.mp4` (`startFromS: 0.00`, `clipEndS: 2.20`, reproduït a `0.70x` en bucle continu sense talls, `objectPosition: "38% 36%"`, `scale: 1.18`, on la noia del vestit verd va dreta al descapotable vermell i la seva cua rossa oneja al vent). **Damunt mateix de la seva cua rossa en moviment** es superposa la cadena de 6 nusos (`Nus 1` a l'arrel del cap → `Nus 6` a la punta del cabell) units per 5 molles neó:
     - A *"el primer nus s'estira"* (`46,74 s`), el `Nus 1` brilla en àmbar `#F59E0B` i estira la `Molla 1`.
     - A *"estira la molla del següent"* (`48,10 s`), la tracció passa a la `Molla 2` i `Molla 3`.
     - A *"i la tensió viatja de dalt a baix de la cabellera"* (`49,20 s`), un pols lluminós (`getPointAtLength` + `<Trail lagInFrames={0.2} layers={5} trailOpacity={0.45}>`) recorre tota la cadena des del `Nus 1` fins al `Nus 6` reproduint l'ona exacta que fa el cabell al descapotable.
- **[SFX]:** `whoosh.wav` a *descapotable*, `pop.wav` a *nus*, `swipe.wav` a *viatja*

---

## BLOC 3: EL DESASTRE DEL MOVIMENT HARMÒNIC SIMPLE I L'ESMORTEÏMENT [P9 - P12 · 00:52,44 - 01:13,37]

### P9 · 52,44–57,27
- **VEU:** "I quin és el desastre si només poses aquesta fórmula? Que crea un moviment harmònic simple perfecte:"
- **[VISUAL]:** Escena `MathScene` (`look: "math"`) amb finestra HUD superior de `clip_hair_mud_girl.mp4` (`startFromS: 0.70`, `clipEndS: 2.15`, `objectPosition: "50% 34%"`, on la noia sacseja les cues) + `CabraExplica` (`rol: "explica"`, gestos `point`, `explain`, expressió `shocked`). Al panell matemàtic central apareix la fórmula sola marcada amb alerta:
  $$F = -k \cdot \Delta x \implies \text{M.H.S. PERFECTE}$$
  i a sota es traça amb `evolvePath` la gràfica posició-temps $x(t) = A\cos(\omega t)$: una ona sinusoïdal vermella/cian d'**amplitud $A$ totalment constant** que no s'escurça mai.
- **[SFX]:** `alert.wav` a *desastre*, `impact.wav` a *harmònic*

### P10 · 57,27–62,86
- **VEU:** "com que l'energia es conserva, després d'un sol salt el cabell es quedaria botant amunt i avall fins a l'infinit."
- **[VISUAL]:** Composició doble d'alt impacte sincronitzada amb el rebot infinit:
  - **Esquerra / Fons HUD:** `clip_hair_mud_girl.mp4` (`startFromS: 0.95` → `clipEndS: 2.05`, reproduït en **bucle ping-pong ràpid endavant-enrere** perquè es vegin literalment les cues de cabell botant amunt i avall sense aturar-se mai!).
  - **Dreta / Simulació sobreposada:** un floc de cabell simulat amb 6 molles vermelles `#FF3B5C` rebota embogit amunt i avall amb `<Trail>` mentre la barra d'energia mecànica marca `ENERGIA E = ½ k A² = 100% (NO ES PERD MAI)` i l'etiqueta parpelleja `REBOT INFINIT (t → ∞)`. `CabraExplica` fa el gest `facepalm`.
- **[SFX]:** `pop.wav` a *conserva*, `whoosh.wav` a *botant*, `alert.wav` a *infinit*

### P11 · 62,86–68,13
- **VEU:** "Per evitar-ho, la consola hi afegeix una força d'amortiment o fregament proporcional a la velocitat,"
- **[VISUAL]:** Escena `MathScene` (`look: "math"`) amb `clip_hair_convertible_wind.mp4` subtil al fons (`25%` opacitat) + `CabraExplica` (`rol: "explica"`, gestos `chalk`, `thumbsUp`, expressió `proud`). Damunt del diagrama de molles del cabell apareixen fletxes de **fregament amb l'aire** en sentit contrari al moviment de cada nus ($\vec{F}_{\text{freg}}$ oposada a $\vec{v}$), i a la pissarra KaTeX s'afegeix amb un estampit neó àmbar `#F59E0B` el segon terme:
  $$F_{\text{amortiment}} = -b \cdot v$$
  amb les etiquetes clares: `b = coeficient d'amortiment (fregament)` i `v = velocitat del cabell`.
- **[SFX]:** `keyboard.wav` a *consola*, `impact.wav` a *amortiment*, `whoosh.wav` a *velocitat*

### P12 · 68,13–73,37
- **VEU:** "de manera que l'equació completa va dissipant l'energia fins que el cabell s'atura suaument sobre les espatlles."
- **[VISUAL]:** Sincronització exacta en dues meitats encadenades:
  1) **`68,13–70,72 s` (*"de manera que l'equació completa va dissipant l'energia"*):** al panell superior brilla l'**equació completa de l'oscil·lador harmònic esmorteït**:
     $$F_{\text{total}} = -k \cdot \Delta x - b \cdot v$$
     mentre `evolvePath` dibuixa en verd/cian `#00F5D4` la corba esmorteïda $x(t) = A e^{-\gamma t}\cos(\omega t)$ tancada dins les dues línies punteguides de l'envolupant exponencial $\pm A e^{-\gamma t}$, i la barra d'energia baixa de `100%` a `0%` (`ENERGIA DISSIPADA`).
  2) **`70,72–73,37 s` (*"fins que el cabell s'atura suaument sobre les espatlles."*):** en el marc principal es mostra en gran `clip_hair_rooftop_clean.mp4` (`startFromS: 0.85`, `clipEndS: 2.35`, `objectPosition: "50% 36%"`, `scale: 1.15`) **exactament en l'instant en què la cabellera rossa de la noia del terrat acaba el gir, frena la seva oscil·lació i reposa suaument sobre les seves espatlles**, amb les molles vectorials sobreposades passant de vermell/àmbar (tensió) a cian suau en repòs ($\Delta x \to 0, v \to 0$).
- **[SFX]:** `click.wav` a *equació*, `whoosh.wav` a *dissipant*, `pop.wav` a *espatlles*

---

## BLOC 4: CLIFFHANGER PART 4 (POLICIA I SELECTIVITAT) + CTA + BUCLE [P13 - P15 · 01:13,37 - 01:27,02]

### P13 · 73,37–82,38
- **VEU:** "Ara bé, si això et sembla càlcul pur, no t'imagines la fórmula de Matemàtiques de Selectivitat que fa servir la policia del joc per saber si t'ha vist o si estàs amagat darrere seu."
- **[VISUAL]:** Doble tall de gameplay policial sincronitzat amb les dues situacions que descriu la veu + vectors sobreposats:
  1) **`73,37–80,93 s` (*"Ara bé, si això et sembla càlcul pur, no t'imagines la fórmula de Matemàtiques de Selectivitat que fa servir la policia del joc per saber si t'ha vist"*):** pantalla completa amb `gameplay_police_on_foot_sight.mp4` (`startFromS: 0.00`, `clipEndS: 5.30`, `objectPosition: "50% 45%"`, on el protagonista corre a peu davant dels cotxes patrulla i els policies el tenen a la vista). Damunt del policia i del jugador es dibuixen en temps real dos vectors neó: el vector mirada del policia $\vec{v}$ i el vector posició cap al jugador $\vec{u}$ amb un **con de visió vermell (`T'HA VIST · u · v > 0`)**, la fórmula KaTeX $\vec{u}\cdot\vec{v} = |\vec{u}||\vec{v}|\cos\alpha$ i el prop `examen` (`MATEMÀTIQUES II · SELECTIVITAT`).
  2) **`80,93–82,38 s` (*"o si estàs amagat darrere seu."*):** tall directe a `gameplay_police_behind_wall.mp4` (`startFromS: 5.50`, `clipEndS: 9.50`, `objectPosition: "50% 48%"`, on el cotxe policial xoca/queda separat per l'estructura i el mur de l'esquerra) amb el vector de visió canviant a verd/cian (`AMAGAT DARRERE SEU · u · v < 0 / MUR INTERPOSAT`).
- **[SFX]:** `pop.wav` a *Selectivitat*, `alert.wav` a *policia*, `whoosh.wav` a *amagat*

### P14 · 82,38–85,39
- **VEU:** "Però això ho veurem a la part 4. Segueix-me per no perdre-t'ho,"
- **[VISUAL]:** Escena `StoryScene` (`look: "story"`, escenari `city-night` combinat amb `gameplay_police_car_chase.mp4` `startFromS: 0.00` → `clipEndS: 2.50` enfosquit al fons). Personatge `estudiant` (`framing: "bust"`, `expressions: ["happy", "wink"]`, `states: ["point", "celebrate"]`, rol `jugador`) i **`CabraCTA`** (`rol: "cta"`, gestos `celebrate`, `point`, `thumbsUp`, expressions `happy`, `wink`) entrant en primer pla i prement el botó brillant `SEGUEIX-ME · PART 4: POLICIA I VECTORS`.
- **[SFX]:** `pop.wav` a *4*, `click.wav` a *Segueix-me*

### P15 · 85,39–87,02
- **VEU:** "perquè ara ja saps per què..."
- **[VISUAL]:** Transició de bucle perfecte (`Seamless Loop`) cap al segon `0,00`: zoom-through ràpid sobre `clip_hair_rooftop_clean.mp4` (`startFromS: 0.00`, `clipEndS: 0.90`, `objectPosition: "50% 34%"`) que s'encadena amb l'entrada de `P1` (*"...perquè ara ja saps per què / L'escena que va deixar mig món amb la boca oberta al GTA 6..."*).
- **[SFX]:** `whoosh.wav` a *saps*
