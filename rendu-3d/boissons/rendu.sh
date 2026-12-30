#!/usr/bin/env bash
# Calcule la vaisselle et les garnitures des boissons avec Blender 5.3 ; les images déjà présentes sont sautées.
#   bash rendu-3d/boissons/rendu.sh <dossier de sortie absolu> [noms]      puis : python rendu-3d/boissons/exporter.py <ce dossier>
set -uo pipefail
ici="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"; sortie="${1:?dossier de sortie}"; shift
blender="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
nice -n 15 "$blender" -b -t 4 --python-exit-code 3 -P "$ici/scene.py" -- "$sortie" "${TAILLE:-900}" "${FINESSE:-24}" "$@" 2>&1 | grep -aE '^IMG|Error|line [0-9]'
echo TERMINE
