import { FROMAGES, GARNITURES, PIZZAS, SAUCES, type Garniture, type Pizza, type Recette, type Taille } from '@/constants/pizzas'

const adresses = (fichiers: Record<string, unknown>) => Object.fromEntries(Object.entries(fichiers).map(([chemin, url]) => [chemin.split('/').pop()!.replace('.webp', ''), url as string]))
export const BASES = adresses(import.meta.glob('@/assets/pizza/bases/*.webp', { eager: true, query: '?url', import: 'default' }))
const MORCEAUX = adresses(import.meta.glob('@/assets/pizza/morceaux/*.webp', { eager: true, query: '?url', import: 'default' }))
/** Les pizzas de la carte, calculées entières : le nom du fichier est le champ `photo` du plat. */
export const ENTIERES = adresses(import.meta.glob('@/assets/pizza/entieres/*.webp', { eager: true, query: '?url', import: 'default' }))
export const PORTIONS = adresses(import.meta.glob('@/assets/pizza/portions/*.webp', { eager: true, query: '?url', import: 'default' }))

/* ---------- Prix ---------- */

export const prixDe = (pizza: Pizza, taille: Taille) => pizza.prix.find(p => p.taille === taille)?.prix

/** La pizza de la carte qui a exactement cette recette, s'il y en a une. */
export const reconnaitre = ({ sauce, fromage, garnitures }: Recette) => PIZZAS.find(({ recette: r }) =>
  r.sauce === sauce && r.fromage === fromage && r.garnitures.length === garnitures.length && r.garnitures.every(g => garnitures.includes(g)))

/** La pizza de la carte la plus avantageuse pour cette base, une fois payés les ingrédients qu'elle n'a pas. */
const meilleure = (sauce: Recette['sauce'], fromage: Recette['fromage'], garnitures: Garniture[], taille: Taille) => PIZZAS
  .filter(p => p.recette.sauce === sauce && p.recette.fromage === fromage && prixDe(p, taille))
  .map(pizza => {
    const ajouts = GARNITURES.filter(g => garnitures.includes(g.id) && !pizza.recette.garnitures.includes(g.id))
    return { pizza, ajouts, prix: ajouts.reduce((total, g) => total + g.supplement, prixDe(pizza, taille)!) }
  })
  .sort((a, b) => a.prix - b.prix || a.ajouts.length - b.ajouts.length)[0]

/** Le prix d'une recette libre. Il ne baisse jamais quand on ajoute un ingrédient et ne dépasse jamais une pizza de la carte aussi garnie. */
export function estimer({ sauce = 'tomate', fromage = 'fromage', garnitures }: Recette, taille: Taille) {
  const [a, b] = [meilleure(sauce, 'fromage', garnitures, taille), meilleure('tomate', fromage, garnitures, taille)]
  return a && b && (a.prix > b.prix ? a : b)
}

export const decrire = ({ sauce, fromage, garnitures }: Recette) => [
  SAUCES.find(s => s.id === sauce)?.mot, FROMAGES.find(f => f.id === fromage)?.mot, ...GARNITURES.filter(g => garnitures.includes(g.id)).map(g => g.mot),
].filter(Boolean).join(', ')

/* ---------- Dessin ---------- */

const cache = new Map<string, Promise<HTMLImageElement>>()
export function charger(url: string) {
  if (!cache.has(url)) cache.set(url, (async () => { const image = new Image(); image.src = url; await image.decode(); return image })())
  return cache.get(url)!
}

const nomBase = ({ sauce, fromage }: Recette) => (sauce ? `base-${sauce}${fromage ? '-fromage' : ''}` : fromage ? 'base-tomate-fromage' : 'base-nue')
export const images = (recette: Recette) => Promise.all([BASES[nomBase(recette)], ...recette.garnitures.map(g => MORCEAUX[g])].map(charger))

/** La pizza sur une toile, entière ou faite de deux moitiés, prête pour sa boîte. `echelle` : sa taille à l'écran avant l'emballage. */
export async function photographier(recettes: Recette[], echelle: number) {
  const toile = document.createElement('canvas'), ctx = toile.getContext('2d')!, C = toile.width = toile.height = 1000
  for (const [i, recette] of recettes.entries()) {
    const entiere = ENTIERES[reconnaitre(recette)?.photo ?? ''], face = document.createElement('canvas')
    face.width = face.height = C
    if (entiere) face.getContext('2d')!.drawImage(await charger(entiere), 0, 0, C, C)
    else dessinerPizza(face.getContext('2d')!, recette, await images(recette))
    const l = C / recettes.length
    ctx.drawImage(face, i * l, 0, l, C, i * l, 0, l, C)
  }
  return { toile, largeur: LARGEUR_SCENE, aplat: true, depart: { largeur: LARGEUR_SCENE / echelle, centre: 0 } }
}

/** Largeur couverte par une image de pizza, dans les unités de la scène 3D. */
const LARGEUR_SCENE = 3.36
const ANGLE_OR = Math.PI * (3 - Math.sqrt(5))
const RAYON = 0.3, TAILLE_MORCEAU = 0.205, DUREE = 420, CADENCE = 34
export const DUREE_CHUTE = DUREE + 17 * CADENCE

/** Dessine la pizza vue de dessus. `chute` donne l'âge (ms) des garnitures qui viennent d'être ajoutées. */
export function dessinerPizza(ctx: CanvasRenderingContext2D, recette: Recette, [base, ...morceaux]: HTMLImageElement[], chute: Partial<Record<Garniture, number>> = {}) {
  const c = ctx.canvas.width
  ctx.clearRect(0, 0, c, c)
  ctx.drawImage(base, 0, 0, c, c)
  recette.garnitures.forEach((id, rang) => {
    const index = GARNITURES.findIndex(g => g.id === id), { nombre } = GARNITURES[index]
    const image = morceaux[rang], cote = image.height
    for (let i = 0; i < nombre; i++) {
      const t = Math.min(1, Math.max(0, ((chute[id] ?? Infinity) - i * CADENCE) / DUREE))
      if (!t) continue
      const angle = i * ANGLE_OR + index * 1.9, rayon = RAYON * Math.sqrt((i + 0.35 + (index % 3) * 0.2) / nombre)
      const rebond = 1 + (1 - t) ** 2 * 1.3 - Math.sin(Math.PI * t) * 0.08, taille = c * TAILLE_MORCEAU * rebond
      ctx.save()
      ctx.globalAlpha = Math.min(1, t * 3)
      ctx.translate(c * (0.5 + rayon * Math.cos(angle)), c * (0.5 + rayon * Math.sin(angle) - (1 - t) ** 2 * 0.22))
      ctx.rotate(i * 2.1 + index)
      ctx.drawImage(image, (i % 3) * cote, 0, cote, cote, -taille / 2, -taille / 2, taille, taille)
      ctx.restore()
    }
  })
}
