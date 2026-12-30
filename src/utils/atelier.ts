import type { Atelier, Calque, Recette } from '@/constants/ateliers'
import { CARTE } from '@/constants/carte'
import { estEnroule } from '@/constants/emballages'
import type { Produit } from './emballage'
import { intitule } from './format'
import { BASES, charger } from './pizza'

const parDossier = (fichiers: Record<string, string>) => Object.fromEntries(Object.entries(fichiers).map(([chemin, url]) => [chemin.split('ateliers/')[1].replace(/portions\/|lots\/|\.webp/g, ''), url]))
const IMAGES = parDossier(import.meta.glob<string>('@/assets/ateliers/*/*.webp', { eager: true, query: '?url', import: 'default' }))
const PORTIONS = parDossier(import.meta.glob<string>('@/assets/ateliers/*/portions/*.webp', { eager: true, query: '?url', import: 'default' }))
/** Pour les ingrédients en morceaux : une couleur (rouge, vert, bleu) par poignée. */
const LOTS = parDossier(import.meta.glob<string>('@/assets/ateliers/*/lots/*.webp', { eager: true, query: '?url', import: 'default' }))
export const portion = ({ famille }: Atelier, id: string) => PORTIONS[`${famille}/${id === 'double' ? 'steak' : id}`]

/* ---------- Recette et prix ---------- */

const contient = (r: Recette, autre: Recette) => autre.every(id => r.includes(id))
export const reconnaitre = ({ connus }: Atelier, r: Recette) => connus.find(({ recette }) => recette.length === r.length && contient(r, recette))
export const nomConnu = ({ nom, precision }: Atelier['connus'][number]) => intitule(nom, precision)
/** La recette de départ d'un plat de la carte, si l'atelier sait le faire. */
export const recetteDe = ({ connus, departs }: Atelier, plat: string) => connus.find(c => c.nom === plat)?.recette ?? departs?.[plat]
const prixDuPlat = (nom: string) => CARTE.flatMap(r => r.plats).find(p => p.nom === nom)!.prix[0].prix

/**
 * Le prix d'un plat de la carte est toujours le sien. Sinon on part du plat le plus complet déjà contenu dans la recette et on ajoute les suppléments ;
 * et retirer un ingrédient d'un plat ne le fait jamais coûter plus cher.
 */
export function prixDe(atelier: Atelier, r: Recette) {
  const connue = reconnaitre(atelier, r)
  if (connue) return prixDuPlat(connue.nom)
  const base = atelier.connus.filter(c => contient(r, c.recette)).sort((a, b) => b.recette.length - a.recette.length)[0]
  const calcule = atelier.prix(r) + (base ? prixDuPlat(base.nom) - atelier.prix(base.recette) : 0)
  return Math.min(calcule, ...atelier.connus.filter(c => contient(c.recette, r)).map(c => prixDuPlat(c.nom)))
}

export function decrire({ groupes }: Atelier, r: Recette) {
  const choix = groupes.flatMap(g => g.choix), noms = groupes[0].mode === 'boules' ? r.map(id => choix.find(c => c.id === id)!) : choix.filter(c => r.includes(c.id))
  return noms.map(({ nom }) => /Nutella|Lotus|Zaatar$/.test(nom) && nom !== 'Zaatar' ? nom : nom.toLowerCase()).join(', ')
}

/* ---------- Dessin ---------- */

type Image = HTMLImageElement | HTMLCanvasElement
export type Pile = (Calque & { source: HTMLImageElement; poignees?: HTMLCanvasElement[] })[]

const poignees = new Map<string, Promise<HTMLCanvasElement[] | undefined>>()
/** Découpe un ingrédient en trois poignées, pour qu'elles tombent l'une après l'autre. */
function decouper(nom: string, source: HTMLImageElement) {
  if (!poignees.has(nom)) poignees.set(nom, (async () => {
    if (!LOTS[nom]) return
    const masque = await charger(LOTS[nom])
    return [0, 1, 2].map(k => {
      const forme = new OffscreenCanvas(masque.width, masque.height).getContext('2d')!, toile = document.createElement('canvas'), ctx = toile.getContext('2d')!
      forme.drawImage(masque, 0, 0)
      const pixels = forme.getImageData(0, 0, masque.width, masque.height)
      for (let i = 0; i < pixels.data.length; i += 4) pixels.data[i + 3] = pixels.data[i + k] > 90 ? 255 : 0
      forme.putImageData(pixels, 0, 0)
      toile.width = toile.height = source.width
      ctx.drawImage(forme.canvas, 0, 0, toile.width, toile.height)
      ctx.globalCompositeOperation = 'source-in'
      ctx.drawImage(source, 0, 0)
      return toile
    })
  })())
  return poignees.get(nom)!
}

export const chargerPile = (atelier: Atelier, r: Recette, ferme = false): Promise<Pile> => {
  const calques = atelier.pile(r)
  if (ferme) calques.push(...(atelier.couvercle ?? []).map(image => ({ cle: image, image, z: 0, devant: true })))
  return Promise.all(calques.map(async c => {
    const nom = `${atelier.famille}/${c.image}`, source = await charger(c.image === 'pate' ? BASES['base-nue'] : IMAGES[nom])
    return { ...c, source, poignees: await decouper(nom, source) }
  }))
}

const ombres = new WeakMap<Image, HTMLCanvasElement>()
/** La silhouette floue d'un calque : l'ombre qu'il porte sur ce qui est dessous. */
function ombre(image: Image) {
  let toile = ombres.get(image)
  if (!toile) {
    toile = document.createElement('canvas')
    toile.width = toile.height = 320
    const ctx = toile.getContext('2d')!
    Object.assign(ctx, { shadowColor: 'rgb(45 14 8 / .55)', shadowBlur: 9, shadowOffsetX: 1000 })
    ctx.drawImage(image, -1000, 0, 320, 320)
    ombres.set(image, toile)
  }
  return toile
}

type Options = { largeur: number; centre: number; leves?: Record<string, number>; sol?: boolean; garniture?: boolean }
const SOL = { bas: 0, rayon: 1.42 }
/** Empile les calques. `leves` : de combien chacun est encore en l'air. `garniture` : sans ce qui porte le reste (le pain d'un chawarma). */
export function dessinerPile(ctx: CanvasRenderingContext2D, atelier: Atelier, pile: Pile, { largeur, centre, leves = {}, sol = true, garniture = false }: Options) {
  const L = ctx.canvas.width, px = L / largeur, angle = atelier.inclinaison * Math.PI / 180
  ctx.clearRect(0, 0, L, L)
  pile.forEach(({ cle, source, poignees: lots, x = 0, y = 0, z, echelle = 1, moitie, miroir, devant }, i) => {
    if (garniture && !i) return
    const chute = leves[cle] ?? 0, cote = atelier.largeurImage * echelle * px, gauche = L / 2 + x * px - cote / 2
    const poser = (image: Image, enLair: number) => {
      const haut = L / 2 + (centre - z * Math.sin(angle) - y * Math.cos(angle) - enLair) * px - cote / 2
      ctx.globalAlpha = Math.max(0, 1 - enLair * 0.55)
      if (i && !devant) {
        if (!garniture) ctx.globalCompositeOperation = 'source-atop'
        ctx.drawImage(ombre(image), gauche, haut + (0.045 + enLair) * px, cote, cote)
        ctx.globalCompositeOperation = 'source-over'
      }
      ctx.drawImage(image, gauche, haut, cote, cote)
    }
    ctx.save()
    if (moitie) { ctx.beginPath(); ctx.rect(L / 2, 0, L / 2, L); ctx.clip() }
    if (miroir) { ctx.translate(2 * gauche + cote, 0); ctx.scale(-1, 1) }
    if (lots && chute) lots.forEach((lot, k) => poser(lot, chute * (1 + k * 0.9)))
    else poser(source, chute)
    ctx.restore()
  })
  if (!sol) return
  // l'ombre au sol, glissée sous le produit
  const { bas, rayon } = atelier.sol ?? SOL
  ctx.save()
  ctx.globalCompositeOperation = 'destination-over'
  ctx.translate(L / 2 + 0.05 * px, L / 2 + (centre + bas + 0.07) * px)
  ctx.scale(1, Math.max(0.4, Math.cos(angle)))
  const degrade = ctx.createRadialGradient(0, 0, rayon * 0.55 * px, 0, 0, rayon * px)
  degrade.addColorStop(0, 'rgb(53 18 26 / .42)')
  degrade.addColorStop(1, 'rgb(53 18 26 / 0)')
  ctx.fillStyle = degrade
  ctx.fillRect(-L, -L, 2 * L, 2 * L)
  ctx.restore()
}

/** Le produit fini, prêt à descendre dans sa boîte ; `emballer` : pour un pain qu'on enroule, la garniture seule, puisque le pain est dans le film. */
export async function photographier(atelier: Atelier, r: Recette, emballer = false): Promise<Produit> {
  const toile = document.createElement('canvas'), largeur = 5, boite = atelier.boite?.(r)
  toile.width = toile.height = 1100
  const pile = (await chargerPile(atelier, r)).map(c => emballer && c.serre ? { ...c, echelle: c.serre } : c)
  dessinerPile(toile.getContext('2d')!, atelier, pile, { largeur, centre: 0, sol: false, garniture: emballer && !!boite && estEnroule(boite) })
  return { toile, largeur, aplat: atelier.inclinaison === 0, depart: atelier.vue }
}
