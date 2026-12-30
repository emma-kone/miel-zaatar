/**
 * Les boîtes calculées dans `rendu-3d/ateliers/scene.py` (mêmes valeurs que `VUES` là-bas).
 * `inclinaison` : angle de la caméra (degrés). `largeur` : largeur de scène couverte par l'image. `haut` : place gardée au-dessus pour le couvercle ouvert.
 * `fermee` : cadrage final sur la boîte fermée (largeur de scène, hauteur du centre).
 * `enroule` : pas de boîte, le pain se replie sur sa garniture puis le papier l'emballe. Le film montre donc aussi le pain.
 */
export const BOITES = {
  pizza: { inclinaison: 38, largeur: 6, haut: 1.4, fermee: { largeur: 4.3, centre: 0.1 } },
  burger: { inclinaison: 64, largeur: 5.3, haut: 1.75, fermee: { largeur: 3.9, centre: 0.75 } },
  gaufre: { inclinaison: 40, largeur: 5.2, haut: 1.25, fermee: { largeur: 3.7, centre: 0.2 } },
  barquette: { inclinaison: 42, largeur: 5.2, haut: 0.85, fermee: { largeur: 4.1, centre: 0.15 } },
  pita: { inclinaison: 42, largeur: 3.9, haut: 0, fermee: { largeur: 3.7, centre: 0 }, enroule: true },
  tortilla: { inclinaison: 42, largeur: 3.9, haut: 0, fermee: { largeur: 3.7, centre: 0 }, enroule: true },
} as const
/** Images d'une boîte : ouverte à 0, fermée à la dernière. */
export const NB_IMAGES = 12
/** Images d'un pain qu'on enroule : replié à `ROULE`, emballé à la dernière. */
export const NB_FILM = 40, ROULE = 17
export type Boite = keyof typeof BOITES
export const estEnroule = (boite: Boite) => 'enroule' in BOITES[boite]
