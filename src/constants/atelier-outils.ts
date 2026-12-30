import type { Boite } from './emballages'
import { CARTE } from './carte'

/**
 * Les ateliers où l'on empile des images calculées dans `rendu-3d/ateliers/`. Une recette est la liste des choix, par identifiant.
 * Les `supplement` (F) sont déduits des plats de la carte ; ceux marqués ESTIMÉ n'y figurent pas : au restaurant de les valider.
 */
export type Choix = { id: string; nom: string; supplement: number }
/** `un` : un seul choix, toujours présent. `plusieurs` : on ajoute et on retire. `boules` : on empile jusqu'à trois fois, même parfum compris. */
export type Groupe = { titre: string; mode: 'un' | 'plusieurs' | 'boules'; choix: Choix[] }
/** Une image de la pile : `x`, `y` (profondeur) et `z` (hauteur) en unités de scène, `moitie` pour n'en garder que la droite, `miroir` pour que deux tas voisins ne se répètent pas, `serre` pour l'échelle à prendre une fois en boîte, `devant` pour la paroi avant d'un pot. */
export type Calque = { cle: string; image: string; x?: number; y?: number; z: number; echelle?: number; moitie?: boolean; miroir?: boolean; serre?: number; devant?: boolean }
export type Recette = string[]
/** `precision` complète le nom dans la commande. `suppose` : la carte ne donne pas la composition, celle-ci est à confirmer. */
export type Connu = { nom: string; recette: Recette; precision?: string; suppose?: boolean }
export type Atelier = {
  famille: string; titre: string; nom: string; emballe: string; encore: string; fond: string
  /** Angle de la caméra (degrés), largeur de scène d'une image, cadrage à l'écran. */
  inclinaison: number; largeurImage: number; vue: { largeur: number; centre: number }
  /** Où le produit touche la table, quand ce n'est pas à hauteur zéro. */
  sol?: { bas: number; rayon: number }
  /** Sans boîte, ce sont les calques `couvercle` qui se posent. */
  boite?: (r: Recette) => Boite; couvercle?: string[]
  depart: Recette; groupes: Groupe[]
  /** Le prix par simple addition ; `utils/atelier.ts` en déduit le prix affiché, aligné sur les plats de la carte. */
  prix: (r: Recette) => number
  /** Les plats de la carte que l'atelier sait reproduire. */
  connus: Connu[]
  /** Recettes de départ des plats que l'atelier ne nomme pas lui-même. */
  departs?: Record<string, Recette>
  /** Nom de la ligne de commande quand la recette n'est pas un plat de la carte. */
  libelle: (r: Recette, details: string) => string
  pile: (r: Recette) => Calque[]
}

export const prixCarte = (rubrique: string, nom: string) => CARTE.find(r => r.id === rubrique)!.plats.find(p => p.nom === nom)!.prix[0].prix
export const estime = (nom: string) => (_: Recette, details: string) => `${nom} : ${details}, prix estimé à confirmer`
export const total = (groupes: Groupe[], r: Recette) => groupes.flatMap(g => g.choix).filter(c => r.includes(c.id)).reduce((t, c) => t + c.supplement, 0)
/** Écrit une liste de choix sans répéter les noms de champs. */
export const choix = (...lignes: [id: string, nom: string, supplement?: number][]): Choix[] => lignes.map(([id, nom, supplement = 0]) => ({ id, nom, supplement }))
