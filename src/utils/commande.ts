import { APPARENCES } from '@/constants/apparences'
import { CARTE, type Rubrique } from '@/constants/carte'
import type { Ligne } from '@/contexts/commande'

const VIGNETTES = import.meta.glob<string>('@/assets/vignettes/*.webp', { eager: true, import: 'default', query: '?url' })
export const photoPlat = (photo: string) => VIGNETTES[`/src/assets/vignettes/${photo}.webp`]

const A_CONFIRMER = /, prix (?:estimé )?à confirmer$/
/** Un produit composé s'appelle « Burger composé : steak, cheddar, prix estimé à confirmer ». */
export function lireLigne({ nom }: Ligne) {
  const [titre, ...details] = nom.replace(A_CONFIRMER, '').split(' : ')
  return { titre, details: details.join(' : '), aConfirmer: A_CONFIRMER.test(nom) }
}

const sansTaille = (nom: string) => nom.replace(/ \([^)]*\)$/, '')
const COMPOSES: [RegExp, string][] = [[/^Pizza/, 'pizzas'], [/^Burger/, 'burgers'], [/^Manakish/, 'manakishs'], [/^Crêpe/, 'crepes'], [/^Gaufre/, 'gaufres']]
/** Le plat de la carte et sa rubrique ; pour un produit composé, sa rubrique seule. */
function retrouver(ligne: Ligne) {
  const nom = sansTaille(lireLigne(ligne).titre)
  for (const rubrique of CARTE) { const plat = rubrique.plats.find(p => p.nom === nom); if (plat) return { rubrique, plat } }
  return { rubrique: CARTE.find(r => r.id === COMPOSES.find(([motif]) => motif.test(nom))?.[1]) }
}
export function photoLigne(ligne: Ligne) {
  if (ligne.image) return ligne.image
  const { rubrique, plat } = retrouver(ligne)
  return plat ? photoPlat(plat.photo) : rubrique && APPARENCES[rubrique.id].image
}

/** De quoi compléter un repas, dans l'ordre où cela manque le plus souvent. */
const IDEES: [Rubrique['univers'], string[]][] = [
  ['boisson', ['Jus de citron à la menthe et miel', 'Eau minérale 0,5 l', 'Thé libanais']],
  ['sucre', ['Crêpe Nutella', 'Gaufre Nutella', 'Milkshake']],
  ['sale', ['Hommos', 'Plat de frites', 'Taboulé']],
]
/** Ce qui manque à la commande : une boisson, une douceur, puis un plat à partager. */
export function suggerer(lignes: Ligne[]) {
  const presents = new Set(lignes.map(l => retrouver(l).rubrique?.univers))
  const noms = IDEES.find(([univers]) => !presents.has(univers))?.[1] ?? []
  return noms.map(nom => CARTE.flatMap(r => r.plats).find(p => p.nom === nom)!)
}
