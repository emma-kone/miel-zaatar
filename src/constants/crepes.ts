import { CARTE } from './carte'

/**
 * Les prix viennent des crêpes de la carte : chaque `carte` désigne le plat qui fixe le prix de départ.
 * Les `supplement` (F, toutes tailles) sont ESTIMÉS d'après la carte, par exemple choco banane = Nutella + banane = + 500 F.
 * Fraise, miel, champignon et poulet sont servis dans d'autres plats, pas encore en crêpe : au restaurant de les valider.
 */
export const COTES = [{ id: 'sucre', nom: 'Sucrée' }, { id: 'sale', nom: 'Salée' }] as const
export const TARTINADES = [
  { id: 'nutella', nom: 'Nutella', cote: 'sucre', carte: 'Crêpe Nutella' },
  { id: 'lotus', nom: 'Lotus', cote: 'sucre', carte: 'Crêpe Lotus' },
  { id: 'confiture', nom: 'Confiture', cote: 'sucre', carte: 'Crêpe beurre confiture' },
  { id: 'beurre', nom: 'Beurre sucre', cote: 'sucre', carte: 'Crêpe beurre sucre' },
  { id: 'fromage', nom: 'Fromage', cote: 'sale', carte: 'Crêpe beurre sucre' },
  // ESTIMÉ : le prix de départ de ces fromages, et leur présence en cuisine, sont à valider
  { id: 'mozzarella', nom: 'Mozzarella', cote: 'sale', carte: 'Crêpe beurre sucre' },
  { id: 'cheddar', nom: 'Cheddar', cote: 'sale', carte: 'Crêpe beurre sucre' },
  { id: 'chevre', nom: 'Chèvre', cote: 'sale', carte: 'Crêpe Lotus' },
] as const
export const GARNITURES = [
  { id: 'banane', nom: 'Banane', cote: 'sucre', supplement: 500 },
  { id: 'fraise', nom: 'Fraise', cote: 'sucre', supplement: 500 },
  { id: 'miel', nom: 'Miel', cote: 'sucre', supplement: 500 },
  { id: 'jambon', nom: 'Jambon de bœuf', cote: 'sale', supplement: 500 },
  { id: 'poulet', nom: 'Poulet', cote: 'sale', supplement: 500 },
  { id: 'champignon', nom: 'Champignon', cote: 'sale', supplement: 250 },
] as const
export const TAILLES = ['petite', 'grande'] as const

export type Cote = (typeof COTES)[number]['id']
export type Taille = (typeof TAILLES)[number]
export type Tartinade = (typeof TARTINADES)[number]['id']
export type Garniture = (typeof GARNITURES)[number]['id']
export type Recette = { tartinade?: Tartinade; garnitures: Garniture[] }

/** Les crêpes de la carte que l'atelier sait reproduire. */
export const CREPES: { nom: string; recette: Recette; suppose?: boolean }[] = [
  { nom: 'Crêpe Nutella', recette: { tartinade: 'nutella', garnitures: [] } },
  { nom: 'Crêpe choco banane', recette: { tartinade: 'nutella', garnitures: ['banane'] } },
  { nom: 'Crêpe Lotus', recette: { tartinade: 'lotus', garnitures: [] } },
  { nom: 'Crêpe beurre confiture', recette: { tartinade: 'confiture', garnitures: [] } },
  { nom: 'Crêpe beurre sucre', recette: { tartinade: 'beurre', garnitures: [] } },
  { nom: 'Crêpe jambon fromage', recette: { tartinade: 'fromage', garnitures: ['jambon'] } },
  // la carte ne dit pas ce qu'elle contient et n'a qu'une taille : composition à confirmer
  { nom: 'Crêpe spéciale', recette: { tartinade: 'nutella', garnitures: ['banane', 'fraise'] }, suppose: true },
]

const PLATS = CARTE.find(r => r.id === 'crepes')!.plats
export const prixCarte = (nom: string, taille: Taille) => PLATS.find(p => p.nom === nom)!.prix.find(p => p.taille === taille || !p.taille)!.prix
