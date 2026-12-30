#!/usr/bin/env bash
# Calcule les ingrédients et les boîtes avec Blender 5.3 ; les images déjà présentes sont sautées, on peut donc interrompre et reprendre.
#   bash rendu-3d/ateliers/rendu.sh <dossier de sortie absolu> [familles]      puis : python rendu-3d/ateliers/exporter.py <ce dossier>
set -uo pipefail
ici="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"; sortie="${1:?dossier de sortie}"; shift
blender="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
[ $# -gt 0 ] || set -- boite-pizza boite-burger boite-gaufre burger gaufre manakish glace levant-chawarma levant-salade levant-burger levant-film-pita levant-film-tortilla levant-boite-barquette
for f in "$@"; do
  scene=scene.py
  case $f in levant-*) scene=levant.py; f=${f#levant-}; taille=680 ;; boite-*) taille=900 ;; *) taille=640 ;; esac
  nice -n 15 "$blender" -b -t 4 --python-exit-code 3 -P "$ici/$scene" -- "$sortie" $taille 14 "$f" 2>&1 | grep -aE '^IMG|Error:|line [0-9]'
done
echo TERMINE
