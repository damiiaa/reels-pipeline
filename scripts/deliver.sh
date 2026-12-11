#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

COMP="${1:?usage: scripts/deliver.sh <Composition> [nombre] [voz] [musica]}"
NAME="${2:-$COMP}"
VOICE="${3:-public/audio/veu.wav}"
if [ ! -f "$VOICE" ]; then VOICE="public/audio/veu.mp3"; fi
if [ ! -f "$VOICE" ]; then VOICE="public/audio/Veu.mp3"; fi
MUSIC="${4:-public/music/curious.wav}"

mkdir -p out

echo "1/4 · Render con subtítulos"
npx remotion render src/index.ts "$COMP" "out/${NAME}.mp4" \
  --image-format=png --crf=16 --audio-bitrate=320k

echo "2/4 · Render sin subtítulos"
npx remotion render src/index.ts "$COMP" "out/${NAME}-sin-subs.mp4" \
  --props='{"showSubtitles":false}' --image-format=png --crf=16 --audio-bitrate=320k

echo "3/4 · Mezcla de música y normalización"
python3 scripts/mix_audio.py "out/${NAME}.mp4" --music "$MUSIC" --voice "$VOICE" --out "out/${NAME}-FINAL.mp4"
python3 scripts/mix_audio.py "out/${NAME}-sin-subs.mp4" --music "$MUSIC" --voice "$VOICE" --out "out/${NAME}-sin-subs-FINAL.mp4"

echo "4/4 · Control de calidad"
node scripts/qc.mjs --video "out/${NAME}-FINAL.mp4" --out "out/${NAME}-qc.json"

cat > "out/COMO-REHACERLO.md" <<EOF
# Cómo rehacer ${NAME}

## Archivos finales
- \`out/${NAME}-FINAL.mp4\`: versión con subtítulos + música (publicar).
- \`out/${NAME}-sin-subs-FINAL.mp4\`: versión limpia sin subtítulos + música.
- \`out/${NAME}-qc.json\`: informe de QC.

## Comando único
\`\`\`bash
scripts/deliver.sh ${COMP} ${NAME} ${VOICE} ${MUSIC}
\`\`\`

## Pasos manuales
1. Graba la voz en \`public/audio/veu.mp3\`.
2. Limpia silencios y transcribe:
   \`\`\`bash
   /Users/team/Damia/.venv/bin/python scripts/eliminar_silencis.py
   /Users/team/Damia/.venv/bin/python scripts/transcribe.py public/audio/veu.wav
   \`\`\`
3. Valida la alineación:
   \`\`\`bash
   npm run validate:alignment
   \`\`\`
4. Renderiza y mezcla:
   \`\`\`bash
   scripts/deliver.sh ${COMP} ${NAME}
   \`\`\`
5. Revisa \`out/${NAME}-qc.json\` y el MP4 final.

## Zonas seguras
- Superior: 220 px.
- Inferior: 420 px.
- Subtítulos: 1280-1480 px.
- Lados: 60 px.

Activa \`safeOverlay: true\` en \`defaultProps\` para verlas en el preview; no lo dejes en el render final.
EOF

echo "OK -> out/${NAME}-FINAL.mp4"
