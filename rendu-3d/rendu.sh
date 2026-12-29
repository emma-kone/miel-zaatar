#!/usr/bin/env bash
# Recalcule les images du site avec Blender 5.3. Une image dure environ 20 s ; celles déjà présentes sont sautées.
#   bash rendu-3d/rendu.sh gateau 720 12 0.00000 0.50000   images du film (progression de 0 à 1, par pas de 1/192, une sur deux suffit au mobile)
#   bash rendu-3d/rendu.sh pizza  720 12 0.70833
#   bash rendu-3d/rendu.sh table  720 14 1                 la table de la réservation (par pas de 1/96)
#   bash rendu-3d/rendu.sh capacite 720 12 0.0833333       la même table pour 1 + 12 x valeur personnes (ici 2), par pas de 1/96 jusqu'à 0.916667
#   bash rendu-3d/rendu.sh mot    900 48                    le gâteau à personnaliser
#   bash rendu-3d/rendu.sh dessus bases                    pizzas vues de dessus et ingrédients de l'atelier
# Puis : python rendu-3d/film.py public/film  et  python rendu-3d/actifs.py src/assets/pizza
set -euo pipefail
ici="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
blender="${BLENDER:-C:/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
scene=$1; shift
mkdir -p "$ici/film" "$ici/d"
case $scene in gateau) sortie="$ici/film/g_" ;; pizza) sortie="$ici/film/p_" ;; table) sortie="$ici/film/t_" ;; capacite) scene=table; sortie="$ici/film/c_" ;; dessus|mot) sortie="$ici/d/" ;; *) echo "scène inconnue : $scene" >&2; exit 1 ;; esac
"$blender" -b --python-exit-code 3 --python "$ici/$scene.py" -- "$ici" "$ici" "$sortie" "$@"
