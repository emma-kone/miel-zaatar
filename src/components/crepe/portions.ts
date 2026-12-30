import { PORTIONS as PIZZA } from '@/utils/pizza'

const crepe = import.meta.glob<string>('@/assets/crepe/portions/*.webp', { eager: true, query: '?url', import: 'default' })
/** Vignettes des ingrédients ; jambon, poulet et champignon sont ceux de l'atelier pizza. */
export const PORTIONS: Record<string, string> = { ...PIZZA, ...Object.fromEntries(Object.entries(crepe).map(([chemin, url]) => [chemin.split('/').pop()!.replace('.webp', ''), url])) }
