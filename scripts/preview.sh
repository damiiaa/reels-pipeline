#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

COMP="${1:?usage: scripts/preview.sh <Composition> [frames]}"
FRAMES="${2:-0-479}"

mkdir -p out
npx remotion render src/index.ts "$COMP" "out/preview-${COMP}.mp4" \
  --frames="$FRAMES" --scale=0.5 --image-format=jpeg
