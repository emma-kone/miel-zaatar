import { CARTE } from './carte'

/**
 * Chaque ingrédient vient de la carte ; `mot` est son nom exact dans le détail des pizzas.
 * `supplement` (F, toutes tailles) est ESTIMÉ d'après les écarts entre pizzas de la carte, par exemple Reine = Margherita + 2 légumes = + 500 F.
 * Le restaurant n'affiche pas ces montants : c'est ici, et seulement ici, qu'on met les siens.
 */
export const GARNITURES = [
  { id: 'champignon', mot: 'champignon', nom: 'Champignon', groupe: 'Légumes', nombre: 11, supplement: 250 },
  { id: 'olive', mot: 'olive', nom: 'Olive', groupe: 'Légumes', nombre: 17, supplement: 250 },
  { id: 'poivron', mot: 'poivron', nom: 'Poivron', groupe: 'Légumes', nombre: 9, supplement: 250 },
  { id: 'oignon', mot: 'oignon', nom: 'Oignon', groupe: 'Légumes', nombre: 9, supplement: 250 },
  { id: 'mais', mot: 'maïs', nom: 'Maïs', groupe: 'Légumes', nombre: 16, supplement: 250 },
  { id: 'poivre', mot: 'poivre', nom: 'Poivre', groupe: 'Légumes', nombre: 14, supplement: 250 },
  { id: 'poulet', mot: 'poulet', nom: 'Poulet', groupe: 'Viandes', nombre: 11, supplement: 500 },
  { id: 'viande', mot: 'viande', nom: 'Viande', groupe: 'Viandes', nombre: 13, supplement: 500 },
  { id: 'jambon', mot: 'jambon de bœuf', nom: 'Jambon de bœuf', groupe: 'Viandes', nombre: 9, supplement: 500 },
  { id: 'merguez', mot: 'merguez', nom: 'Merguez', groupe: 'Viandes', nombre: 13, supplement: 1000 },
  { id: 'thon', mot: 'thon', nom: 'Thon', groupe: 'Mer', nombre: 11, supplement: 1250 },
  { id: 'crevette', mot: 'crevette', nom: 'Crevette', groupe: 'Mer', nombre: 10, supplement: 1000 },
  { id: 'saumon', mot: 'saumon', nom: 'Saumon', groupe: 'Mer', nombre: 8, supplement: 1250 },
] as const
export const GROUPES = ['Légumes', 'Viandes', 'Mer'] as const
export const SAUCES = [{ id: 'tomate', mot: 'sauce tomate' }, { id: 'bolognaise', mot: 'sauce bolognaise' }, { id: 'creme', mot: 'crème fraîche' }] as const
export const FROMAGES = [{ id: 'fromage', mot: 'fromage' }, { id: 'maison', mot: 'fromage Miel & Zaatar' }] as const
export const TAILLES = ['petite', 'moyenne', 'grande'] as const

export type Taille = (typeof TAILLES)[number]
export type Garniture = (typeof GARNITURES)[number]['id']
export type Recette = { sauce?: (typeof SAUCES)[number]['id']; fromage?: (typeof FROMAGES)[number]['id']; garnitures: Garniture[] }

export const PIZZAS = CARTE.find(r => r.id === 'pizzas')!.plats.map(plat => {
  const mots = plat.detail!.split(', ')
  const recette: Recette = {
    sauce: SAUCES.find(s => mots.includes(s.mot))?.id,
    fromage: FROMAGES.find(f => mots.includes(f.mot))?.id,
    garnitures: GARNITURES.filter(g => mots.includes(g.mot)).map(g => g.id),
  }
  return { ...plat, court: plat.nom.replace('Pizza ', ''), recette }
})
export type Pizza = (typeof PIZZAS)[number]
