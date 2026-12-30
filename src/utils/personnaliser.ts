import { ATELIERS } from '@/constants/ateliers'
import { SERVICES } from '@/constants/boissons'
import { CREPES } from '@/constants/crepes'
import { MILKSHAKES } from '@/constants/milkshakes'
import { PIZZAS } from '@/constants/pizzas'
import { recetteDe } from './atelier'

/** Le plat dont on part. `cle` change à chaque sélection : reprendre le même plat le remet à neuf. */
export type Selection = { nom: string; cle: string }

export const aUnAtelier = (rubrique: string) => rubrique === 'pizzas' || rubrique === 'crepes' || rubrique in ATELIERS || rubrique in SERVICES

const sait = (rubrique: string, nom: string) => rubrique === 'pizzas' ? PIZZAS.some(p => p.nom === nom)
  : rubrique === 'crepes' ? CREPES.some(c => c.nom === nom)
    : rubrique in SERVICES ? SERVICES[rubrique].services.some(s => s.plat === nom)
      : rubrique in ATELIERS && !!recetteDe(ATELIERS[rubrique], nom)

/** L'adresse qui ouvre l'atelier de la rubrique avec les ingrédients de ce plat ; rien si aucun atelier ne sait le faire. */
export const lienAtelier = (rubrique: string, nom: string) => {
  const milkshake = rubrique === 'glaces' && nom in MILKSHAKES
  if (milkshake || sait(rubrique, nom)) return `/carte/${rubrique}?plat=${encodeURIComponent(nom)}#${milkshake ? 'atelier-milkshake' : 'personnaliser'}`
}
