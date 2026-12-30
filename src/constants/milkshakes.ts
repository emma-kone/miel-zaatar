import type { Liquide } from './boissons'
import { CARTE } from './carte'

export type Parfum = 'vanille' | 'chocolat' | 'fraise'
export type Ajout = 'banane' | 'fraises' | 'nutella' | 'lotus'
export type Dessus = 'chantilly' | 'coulis-chocolat' | 'coulis-caramel' | 'coulis-fraise' | 'vermicelles' | 'miettes' | 'cerise'
export type Milkshake = { parfums: Parfum[]; ajouts: Ajout[]; dessus: Dessus[] }
type Choix<T> = { id: T; nom: string; mot: string }

/** `couleur` : ce que l'ingrédient donne une fois mixé ; `part` : son poids dans le mélange. */
export const PARFUMS: (Choix<Parfum> & { couleur: Liquide['couleur']; part: number })[] = [
  { id: 'vanille', nom: 'Vanille', mot: 'vanille', couleur: [250, 226, 172], part: 1 }, { id: 'chocolat', nom: 'Chocolat', mot: 'chocolat', couleur: [118, 66, 38], part: 1 }, { id: 'fraise', nom: 'Fraise', mot: 'fraise', couleur: [238, 122, 134], part: 1 },
]
export const AJOUTS: (Choix<Ajout> & { couleur: Liquide['couleur']; part: number })[] = [
  { id: 'banane', nom: 'Banane', mot: 'banane', couleur: [250, 226, 150], part: 0.7 }, { id: 'fraises', nom: 'Fraises', mot: 'fraises fraîches', couleur: [226, 62, 74], part: 0.55 },
  { id: 'nutella', nom: 'Nutella', mot: 'Nutella', couleur: [84, 42, 20], part: 0.6 }, { id: 'lotus', nom: 'Lotus', mot: 'Lotus', couleur: [184, 110, 50], part: 0.6 },
]
export const DESSUS: Choix<Dessus>[] = [
  { id: 'chantilly', nom: 'Chantilly', mot: 'chantilly' }, { id: 'coulis-chocolat', nom: 'Coulis chocolat', mot: 'coulis chocolat' }, { id: 'coulis-caramel', nom: 'Coulis caramel', mot: 'coulis caramel' }, { id: 'coulis-fraise', nom: 'Coulis fraise', mot: 'coulis fraise' },
  { id: 'vermicelles', nom: 'Vermicelles', mot: 'vermicelles' }, { id: 'miettes', nom: 'Éclats Lotus', mot: 'éclats Lotus' }, { id: 'cerise', nom: 'Cerise', mot: 'cerise' },
]
export const DEPART: Milkshake = { parfums: ['fraise'], ajouts: [], dessus: ['chantilly'] }
/** De quoi part l'atelier pour chaque milkshake de la carte. */
export const MILKSHAKES: Record<string, Milkshake> = { Milkshake: DEPART, 'Milkshake spécial': { parfums: ['vanille', 'chocolat'], ajouts: ['nutella'], dessus: ['chantilly', 'coulis-chocolat', 'cerise'] } }
export const MAX_PARFUMS = 2

const prixCarte = (nom: string) => CARTE.find(r => r.id === 'glaces')!.plats.find(p => p.nom === nom)!.prix[0].prix
/** La carte a deux prix. ESTIMÉ : elle ne dit pas ce qui distingue le « spécial » ; on suppose que c'est tout ce qui s'ajoute au parfum et à la chantilly. */
export const estSpecial = ({ ajouts, dessus }: Milkshake) => ajouts.length > 0 || dessus.some(d => d !== 'chantilly')
export const nomMilkshake = (m: Milkshake) => estSpecial(m) ? 'Milkshake spécial' : 'Milkshake'
export const prixMilkshake = (m: Milkshake) => prixCarte(nomMilkshake(m))
export const decrireMilkshake = ({ parfums, ajouts, dessus }: Milkshake) => [
  parfums.length === 2 && !parfums.includes('fraise') ? 'choco vanille' : PARFUMS.filter(p => parfums.includes(p.id)).map(p => p.mot).join(' et '),
  ...AJOUTS.filter(a => ajouts.includes(a.id)).map(a => a.mot), ...DESSUS.filter(d => dessus.includes(d.id)).map(d => d.mot),
].filter(Boolean).join(', ')
