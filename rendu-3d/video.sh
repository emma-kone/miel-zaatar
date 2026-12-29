#!/usr/bin/env bash
# Assemble un film (images WebP transparentes) en vidéo H.264 : couleurs en haut, transparence en bas.
# Une image complète toutes les 8 : reculer dans le film reste immédiat. Le lecteur (src/utils/video.ts) recompose les deux. Usage : video.sh <dossier d'images> <images par seconde> <sortie.mp4>
set -euo pipefail
liste=$(mktemp)
for image in "$1"/*.webp; do echo "file '$(cygpath -m "$(realpath "$image")" 2>/dev/null || realpath "$image")'"; done > "$liste"
ffmpeg -y -v error -r "$2" -f concat -safe 0 -i "$liste" -filter_complex \
  "[0]format=rgba,split[c][t];[t]alphaextract,format=gbrp[t2];[c]premultiply=inplace=1,format=gbrp[c2];[c2][t2]vstack,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" \
  -r "$2" -c:v libx264 -preset slow -crf 21 -threads 3 -profile:v high -bf 0 -g 8 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -movflags +faststart "$3"
rm "$liste"
