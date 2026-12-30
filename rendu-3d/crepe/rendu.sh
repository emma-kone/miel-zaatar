#!/usr/bin/env bash
# Calcule toutes les images de la crêpe avec Blender 5.3 ; celles déjà présentes sont sautées, on peut donc interrompre et reprendre.
#   bash rendu-3d/crepe/rendu.sh <dossier de sortie absolu>      puis : python rendu-3d/crepe/exporter.py <ce dossier>
set -uo pipefail
ici="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"; sortie="${1:?dossier de sortie}"
blender="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
b() { nice -n 15 "$blender" -b -t 4 --python-exit-code 3 -P "$ici/scene.py" -- "$sortie" "$@" 2>&1 | grep -aE '^IMG|Error|line [0-9]'; }
calques="nutella lotus confiture beurre fromage mozzarella cheddar chevre banane fraise miel jambon champignon poulet"
b 640 12 reperes; b 360 24 portion:banane; b 360 24 portion:fraise
( b 640 14 crepe 0:56:1 ) &
( b 640 6 masque 0:25:1; for c in $calques; do b 640 12 $c 0; done ) &
wait; echo TERMINE
