# REEL-SOCORRISTA-V2: EL SOCORRISTA I LA LLUM (SNELL + FERMAT) — NOVA REALITZACIÓ v2

> Mateixa veu i mateix text que `Reel-Socorrista` (v1). Només canvia la realització visual. La veu s'ha tallat en **trossos per pla** (una línia `**VEU:**` per pla); concatenats donen exactament el text original i els `timestamps.json` existents.

## PRINCIPIS DE REALITZACIÓ

- **Estètica v2, pantalla completa 1080×1920, SENSE marges de seguretat.** Els subtítols v2 van a dalt, sense barra (`Captions`, `position="top"`). Cap HUD legacy.
- **Càmera de director:** canvi de pla cada ≤2,5 s, tallat a l'inici d'una paraula. Barreja de talls secs (`cut`), whip-pans, push-ins amb punch-zoom i plans viatgers d'un personatge a l'altre (`cam` de `StoryScene`).
- **La veu és el pensament del socorrista ("tu")**: fa lip-sync (`speaking`) als seus plans. La dona no parla (expressa por). La cabra fa lip-sync als seus plans.
- **Pla zenital (vista des de dalt) NOMÉS en explicar trajectòries** (P7, P10, P12, P19). Mapa a pantalla completa (`MathScene`): sorra a l'esquerra, aigua a la dreta. Els personatges són *insígnies circulars amb la seva cara* (`Character framing="face"` retallat en cercle) perquè continuïn fent expressions.
- **Rutes amb `evolvePath`** (`@remotion/paths`) + `sp()`; punts i etiquetes ancorats amb `getPointAtLength`; estela `Trail` (`@remotion/motion-blur`) en moviments ràpids.
- **Cabra:** al CTA (P21) i, discreta, a l'explicació matemàtica (P16 i un tros curt de P19). Mai és al centre ni tapa el gràfic. No apareix a la resta.
- **SFX suaus:** banc `public/sfx/soft/` amb `SFX_MASTER` 0,4 + ducking 0,5 sota la veu + `sfxGain` 0,6; vol individual ≤0,6; sense `shepardRiser`/`accelClicks`/`alert` doble. 17 SFX en 48 s, només 2 al hook.
- **Bucle perfecte (platja→platja):** a *quan* (46,58) zoom-through amb flash cap al fotograma 0 (P1). L'últim fotograma = fotograma 0. `loopTailS = 1,0` deixa acabar la paraula.
- **`[COMPROBAR]`:** `+2,4 s` (diferència de temps recta vs. corba) i `n_2 = 1,33` (índex de refracció de l'aigua).

---

## BLOC 1: [00:00 - 00:03,8] EL HOOK (Scroll-Stopper)

### P1 · 0,00–0,83
- **VEU:** "Algú s'està ofegant"
- **[VISUAL]:** Escenari `sea` (mood `cold`) a pantalla completa. Personatge `dona` (framing `face`, primer pla extrem), estat `drown`, expressió `scared` → `shocked` a *ofegant* (0,44). Bombolles i esquitxades des del fotograma 0, push-in ràpid i punch-zoom. Fotograma 0 = fotograma final del bucle.
- **[SFX]:** `impact.wav` a *ofegant*.

### P2 · 0,83–1,40
- **VEU:** "a l'aigua,"
- **[VISUAL]:** Escenari `beach`, pla ample viatger. La `dona` (framing `full`, estat `panic`, expressió `scared`, braços amunt) és petita al mar a la dreta. La càmera fa whip-pan cap a l'esquerra fins al `socorrista` a l'arena.

### P3 · 1,40–2,20
- **VEU:** "i el teu instint,"
- **[VISUAL]:** `beach`. `socorrista` (framing `bust`), expressió `surprised` → `determined`, mira cap al mar, lip-sync. Vinyeta `tense` vermella a *instint* (1,70).
- **[SFX]:** `alert.wav` suau a *instint*.

### P4 · 2,20–2,90
- **VEU:** "ara mateix,"
- **[VISUAL]:** Tall sec. `sea`. `dona` (framing `face`), expressió `scared`, estat `panic`; esquitxades.

### P5 · 2,90–3,78
- **VEU:** "el mataria."
- **[VISUAL]:** `beach`. `socorrista` (framing `face`, ulls), expressió `shocked`; punch-zoom a *mataria* (3,18).

---

## BLOC 2: [00:03,8 - 00:14,3] LA TENSIÓ (PERÒ...)

### P6 · 3,78–5,04
- **VEU:** "El teu cap et diu:"
- **[VISUAL]:** Escenari `beach` (mood `warm`). `socorrista` (framing `bust`), expressió `thinking`, estat `think`, lip-sync; bafarada de pensament amb una fletxa recta.

### P7 · 5,04–8,18 (ZENITAL)
- **VEU:** "línia recta. És la distància més curta, oi?"
- **[VISUAL]:** Transició `zoom` (la càmera puja a vista zenital). `MathScene`, mapa a pantalla completa. **Ruta blava (recta cyan)** neix amb `evolvePath` + `sp()` a *recta* (5,70). Insígnies amb cara: `socorrista` (`smug` a *curta*) i `dona` (`scared`). Etiqueta "camí més curt ✓".
- **[SFX]:** `swipe.wav` a *línia* (transició); `click.wav` a *recta*.

### P8 · 8,18–10,24
- **VEU:** "Però a l'arena corres molt més ràpid"
- **[VISUAL]:** Tall a `beach`. `socorrista` (framing `full`), estat `walk` ràpid, expressió `determined`. Càmera de seguiment lateral amb `Trail`.

### P9 · 10,24–10,94
- **VEU:** "que nedant."
- **[VISUAL]:** `sea`. `socorrista` (framing `full`), estat `swim` a càmera lenta, expressió `sad` → `scared`.
- **[SFX]:** `whoosh.wav` greu (rate 0,8) a *nedant* (10,48).

### P10 · 10,94–13,12 (ZENITAL)
- **VEU:** "Si vas recte, perdràs els segons"
- **[VISUAL]:** `MathScene` zenital. El token blau corre a la sorra i es frena a l'aigua (estela `Trail` llarga i lenta). `Odometer` coral que puja amb `+2,4 s` **[COMPROBAR]**. Insígnia del `socorrista` en `scared`.

### P11 · 13,12–14,30
- **VEU:** "que valen una vida."
- **[VISUAL]:** `sea` (mood `tense`). `dona` (framing `face`), expressió `sad` → `scared`, estat `drown`; l'aigua puja pel fotograma i el rellotge bateg en vermell.
- **[SFX]:** `alert.wav` suau (simple) a *vida*.

---

## BLOC 3: [00:14,3 - 00:26,7] EL GIRO SECRET (PER TANT...)

### P12 · 14,30–18,40 (ZENITAL)
- **VEU:** "Per tant, el camí guanyador es doblega de cop just a la vorera de l'aigua."
- **[VISUAL]:** Transició `whip`. `MathScene` zenital. **Ruta groga (amber)** desviada es traça amb `evolvePath` a *camí guanyador* (15,12). Duel de cronòmetres en paral·lel: la groga arriba abans a *doblega* (16,32). El colze a la vorera s'il·lumina a *vorera* (17,56) amb push-in cap al colze. Insígnies: `socorrista` `proud`, `dona` `scared`.
- **[SFX]:** `swipe.wav` a *Per tant*; `whoosh.wav` a *doblega*.

### P13 · 18,40–19,76
- **VEU:** "I aquí ve la bogeria."
- **[VISUAL]:** `beach`. `socorrista` (framing `bust`), expressió `surprised` → `mischief`. Prop `bulb` que fa pop i punch-zoom a *bogeria* (19,20).

### P14 · 19,76–26,66 (MATH · ÒPTICA)
- **VEU:** "La llum fa aquest mateix rescat a cada segon. Un raig làser entra a l'aigua, frena... i es torça."
- **[VISUAL]:** `MathScene` negre neó. La insígnia del socorrista s'encongeix i es converteix en el fotó (a *llum*, 19,92). El raig viatja per l'aire, entra a l'aigua a *làser* (23,52), frena a *frena* (partícules més espaiades) i es doblega a *torça* (26,00) amb `evolvePath`. Normal puntejada. Insígnia del `socorrista` a la cantonada inferior (`thinking` → `surprised`).
- **[SFX]:** `pop.wav` a *llum*; `click.wav` (rate 1,3) a *làser*; `whoosh.wav` (rate 1,2) a *torça*.

---

## BLOC 4: [00:26,7 - 00:40,7] EL CLÍMAX (SNELL + FERMAT)

### P15 · 26,66–29,10
- **VEU:** "Aquest gir no és casual. Es diu"
- **[VISUAL]:** `MathScene`. El raig refractat fa un pols de glow; punch-zoom a *casual* (27,94).

### P16 · 29,10–33,80 (MATH + CABRA EXPLICA)
- **VEU:** "Llei de Snell. Quan la llum trepitja un medi més dens, s'apropa a la vertical."
- **[VISUAL]:** `MathScene`. `FormulaBox` amb `n_1 \sin\theta_1 = n_2 \sin\theta_2` (violeta) a *Snell* (29,59). Arcs θ₁ i θ₂ amb `evolvePath`, etiquetes ancorades amb `getPointAtLength`. `n_2` destacat amb `1,33` **[COMPROBAR]** a *trepitja* (30,94). La normal pulsa a *vertical* (33,28). **Cabra** (`CabraExplica`, `rol:"explica"`, cantonada inferior dreta, estil `neon`) entra a 29,3, assenyala la fórmula i els arcs, fa lip-sync; surt a 33,6.
- **[SFX]:** `pop.wav` a *Snell*.

### P17 · 33,80–36,40 (CAMEU)
- **VEU:** "I tot surt d'un sol principi, el de"
- **[VISUAL]:** Escenari `classroom`, prop `whiteboard`. `cientific` (framing `bust`), expressió `proud`, estat `point`, lip-sync.

### P18 · 36,40–36,94
- **VEU:** "Fermat."
- **[VISUAL]:** Punch-zoom fort. `BigStatement` "PRINCIPI DE FERMAT / MÍNIM TEMPS" (línia 1 blanca, línia 2 amber).
- **[SFX]:** `impact.wav` a *Fermat* (36,40).

### P19 · 36,94–40,74 (ZENITAL + CABRA)
- **VEU:** "L'univers no busca el camí més curt, busca el camí més ràpid."
- **[VISUAL]:** `MathScene` zenital. A *curt* (38,42) la recta grisa queda tatxada amb ✕ i etiqueta "camí més curt". A *ràpid* (40,14) la ruta groga s'il·lumina, el token arriba i punch-zoom. La insígnia de la `dona` passa a `happy`. **Cabra** (`CabraExplica`, `rol:"explica"`, gest `point` → `celebrate`) només entre 38,9 i 40,6, a la cantonada.
- **[SFX]:** `whoosh.wav` a *ràpid*.

---

## BLOC 5: [00:40,7 - 00:47,8] EL CTA + BUCLE PERFECTE (platja → platja)

### P20 · 40,74–41,72
- **VEU:** "Si t'ha volat el cap,"
- **[VISUAL]:** `beach` (mood `warm`). `socorrista` (framing `bust`), expressió `shocked`; "mind blown" amb línies d'explosió i punch-zoom a *volat* (41,18). La cabra entra corrent des de 41,50.

### P21 · 41,72–47,82 (+ cua 1,0 s)
- **VEU:** "deixa un like i segueix-me. I a la propera vegada que el teu instint t'enganyi, recorda què fer quan"
- **[VISUAL]:** Escenari `beach` (mood `warm`). **`CabraCTA`** (`start` 41,5): entra corrent, s'apropa a primer pla, fa lip-sync, `thumbsUp` a *like* (42,02), pica l'ullet, assenyala el botó `+ SEGUEIX-ME` (42,48) i fa un gest de complicitat a *instint* (44,50). A *quan* (46,58): zoom-through amb flash cap al fotograma 0 (P1: `dona` `face` en `sea`). L'última paraula penja i P1 la completa: "…recorda què fer **quan** algú s'està ofegant a l'aigua…".
- **[SFX]:** `pop.wav` a *like*; `click.wav` a *segueix-me*; `whoosh.wav` (rate 0,7, vol baix) a *quan*.

---

## NOTES DE PRODUCCIÓ

- **Mascota:** la cabra (`Cabra`/`CabraExplica`/`CabraCTA`, estil `neon` a les mates i `cartoon` al CTA) surt a P16 (~4 s), P19 (~2 s) i P21 (CTA). La resta sense cabra perquè no es faci pesada.
- **Ordre de rutes:** primer només la ruta blava (P7, P10: recta, lenta); la groga apareix a P12 i guanya el duel. A P19 es tanca la metàfora.
- **Assets:** tots existeixen al catàleg (personatges `dona`, `socorrista`, `cientific`; escenaris `beach`, `sea`, `classroom`; props `bulb`, `whiteboard`; estats `drown`, `panic`, `walk`, `swim`, `think`, `point`; gestos de la cabra `explain`, `point`, `think`, `celebrate`, `thumbsUp`, `wave`). Bombolles, esquitxades, línies d'explosió i el mapa zenital són efectes procedimentals locals al fitxer del reel.
- **SFX disponibles:** `pop`, `whoosh`, `click`, `impact`, `alert`, `keyboard`, `swipe` (banc `public/sfx/soft/` en vídeos nous).
