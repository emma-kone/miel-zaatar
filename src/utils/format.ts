import type { Plat } from '@/constants/carte'

export const francs = (n: number) => n.toLocaleString('fr-FR').replace(/\s/g, '\u00a0')

/** Retire accents et majuscules, pour chercher « creme » et trouver « crème ». */
export const normaliser = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/œ/g, 'oe').toLowerCase()

/** L'identifiant d'un plat dans la page, pour y mener directement. */
export const ancre = (nom: string) => normaliser(nom).replace(/[^a-z0-9]+/g, '-')

const locale = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const aujourdhui = () => locale(new Date())
export const jourLisible = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

/** Intitulé d'un plat dans la commande, par exemple « Pizza royale (moyenne) ». */
export const intitule = (nom: string, taille?: string) => taille ? `${nom} (${taille})` : nom

export const aPartirDe = (plats: Plat[]) => `dès ${francs(Math.min(...plats.flatMap(p => p.prix.map(({ prix }) => prix))))} F`
