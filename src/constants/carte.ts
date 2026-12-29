import donnees from './carte.json'

export type Univers = 'sucre' | 'sale' | 'boisson'
export type Prix = { prix: number; taille?: string }
/** `photo` : nom du fichier dans `src/assets/vignettes/`, partagé par les plats très proches. */
export type Plat = { nom: string; photo: string; detail?: string; prix: Prix[] }
export type Rubrique = { id: string; univers: Univers; titre: string; plats: Plat[] }

export const CARTE = donnees as Rubrique[]
