import { LIQUIDES, type Boisson } from '@/constants/boissons'
import type { Milkshake } from '@/constants/milkshakes'
import { bord, borne, calque, chargerImages, dessinerLiquide, dessinerSol, entre, fond, hauteur, melanger, passage, poser, poserVerrePlein, reporter, rvb, SIN, type Images } from './liquide'
import { chargerBlender, chargerGarnitures, dessinerGobelet, dessinerPreparation, dureeMilkshake } from './milkshake'
import { deroule, dessinerService, dureeService, imagesDe } from './service'

type Ctx = CanvasRenderingContext2D
type Vue = readonly [largeur: number, centre: number]
/** L'emballage d'une boisson, prêt à être joué : `t` en secondes. */
export type Depart = { duree: number; geste: (t: number) => string | undefined; dessiner: (ctx: Ctx, t: number) => void }

const SUPPORT = ['porte', 'porte-devant']
/** Le contenant se soulève, le support glisse dessous, puis il se cale dedans. Durée depuis `debut` : */
const CALAGE = 1.6
const cadrer = (ctx: Ctx, [largeur, centre]: Vue, x = 0, y = 0) => { const L = ctx.canvas.width, px = L / largeur; ctx.setTransform(px, 0, 0, px, L / 2 + x * px, L / 2 + (centre + y) * px) }

function caler(ctx: Ctx, images: Images, t: number, debut: number, vue: Vue, contenant: (leve: number, nu: boolean) => void) {
  const s = t - debut, leve = 1.45 * passage(0, 0.4, s) * (1 - passage(0.8, 1.1, s)) + (s > 1.1 ? 0.04 * Math.exp(-(s - 1.1) * 9) * Math.abs(Math.sin((s - 1.1) * 16)) : 0), x = (1 - passage(0.1, 0.7, s)) * vue[0]
  const poserSupport = (nom: string) => { ctx.save(); cadrer(ctx, vue, x); if (nom === 'porte') dessinerSol(ctx, 1.45); poser(ctx, images[nom], 3.6, 0.45); ctx.restore() }
  if (s > 0.1) poserSupport('porte')
  contenant(leve, s > 0)
  if (s > 0.1) poserSupport('porte-devant')
}

/** Une paille piquée dans le couvercle, au-dessus de la hauteur `z` et sous la hauteur `jusqua`. */
function piquer(ctx: Ctx, images: Images, age: number, z: number, jusqua = 99) {
  if (age < 0) return
  ctx.save(); ctx.beginPath(); ctx.rect(-9, -jusqua * SIN, 18, (jusqua - z) * SIN); ctx.clip()
  ctx.translate(-0.4, -0.1 * SIN - (1 - borne(age / 0.3) ** 2) * 3); poser(ctx, images.paille, 4.2, 1.85); ctx.restore()
}
/** Le couvercle descend et se clipse. */
function couvrir(ctx: Ctx, image: HTMLImageElement, H: number, age: number, largeur: number, centre = 0) {
  if (age < 0) return
  const k = borne(age / 0.34)
  ctx.save(); ctx.globalAlpha = passage(0, 0.3, k); ctx.translate(0, -H * SIN - (1 - k * k) * 2.4); poser(ctx, image, largeur, centre); ctx.restore()
}

/** La boisson servie s'en va, la même part dans son contenant à emporter. */
export async function emporterBoisson(b: Boisson): Promise<Depart> {
  if (b.fermee) return emporterFermee(b, b.fermee)
  const chaud = !!b.vapeur, verre = chaud ? 'tasse-carton' as const : 'gobelet' as const, couvercle = chaud ? 'couvercle-chaud' : 'couvercle-plat'
  const { paille, ...reste } = b, garniture = b.garniture === 'menthe' ? b.garniture : undefined
  // un café serré ne remplit pas un grand gobelet
  const g: Boisson = { ...reste, verre, vapeur: false, garniture, couches: b.verre === 'tasse-expresso' ? b.couches.map(c => ({ ...c, part: c.part * 0.5 })) : b.couches }
  const images = await chargerImages([...new Set([...imagesDe(b), ...imagesDe(g), couvercle, 'paille', ...SUPPORT])])
  const vue: Vue = chaud ? [4.6, 1.5] : [5.2, 1.95], vite = 1.5, H = bord(verre)
  const ferme = (deroule(g).coule + (garniture || b.surface === 'cacao' ? 1.1 : 0.3)) / vite, pique = ferme + 0.45, debut = paille ? pique + 0.4 : pique
  const niveau = hauteur(verre, Math.min(0.95, g.couches.reduce((n, c) => n + c.part, 0)))
  return {
    duree: debut + CALAGE,
    geste: t => t < ferme ? 'à emporter' : t < pique ? 'le couvercle' : t < debut ? 'la paille' : t < debut + CALAGE ? 'bien calé !' : undefined,
    dessiner: (ctx, t) => {
      if (t < 0.55) dessinerService(ctx, images, b, dureeService(b), { decale: passage(0, 0.55, t) })
      caler(ctx, images, t, debut, vue, (leve, nu) => {
        dessinerService(ctx, images, g, Math.min(t, ferme) * vite + Math.max(0, t - ferme), { vue, leve, nu })
        ctx.save(); cadrer(ctx, vue, 0, -leve)
        if (paille) piquer(ctx, images, t - pique, niveau, H)
        couvrir(ctx, images[couvercle], H, t - ferme, 2.2)
        if (paille) piquer(ctx, images, t - pique, H + 0.07)
        ctx.restore()
      })
    },
  }
}

/** L'ombre des bords et le reflet de la lampe sur une canette laquée. */
function galbe(ctx: Ctx) {
  const g = ctx.createLinearGradient(-0.636, 0, 0.636, 0)
  ;([[0, '20 4 8 / .6'], [0.14, '20 4 8 / .18'], [0.24, '255 255 255 / .1'], [0.31, '255 255 255 / .42'], [0.38, '255 255 255 / .1'], [0.5, '255 255 255 / 0'], [0.78, '20 4 8 / .14'], [0.93, '20 4 8 / .46'], [1, '20 4 8 / .3']] as const).forEach(([p, c]) => g.addColorStop(p, `rgb(${c})`))
  return g
}

/** Une canette ou une bouteille part fermée. */
async function emporterFermee(b: Boisson, contenant: 'canette' | 'bouteille'): Promise<Depart> {
  const images = await chargerImages([...new Set([...imagesDe(b), contenant, `${contenant}-corps`, 'surface-lisse', ...SUPPORT])])
  const teinte = melanger(b.couches.map(c => ({ liquide: LIQUIDES[c.liquide], part: c.part }))), vue: Vue = contenant === 'canette' ? [5, 1.65] : [5.6, 2.15], debut = 0.95
  return {
    duree: debut + CALAGE,
    geste: t => t < debut ? 'à emporter' : t < debut + CALAGE ? 'bien calée !' : undefined,
    dessiner: (ctx, t) => {
      if (t < 0.55) dessinerService(ctx, images, b, dureeService(b), { decale: passage(0, 0.55, t) })
      caler(ctx, images, t, debut, vue, (leve, nu) => {
        ctx.save(); cadrer(ctx, vue, (1 - passage(0.1, 0.7, t)) * vue[0], -leve)
        if (!nu) dessinerSol(ctx, 0.62)
        if (contenant === 'canette') {
          poser(ctx, images.canette, 3, 1.1)
          const c = calque(ctx), corps = () => poser(c, images['canette-corps'], 3, 1.1)
          c.save(); corps(); c.globalCompositeOperation = 'multiply'; c.fillStyle = rvb(teinte.couleur); c.fillRect(-9, -9, 18, 18)
          c.globalCompositeOperation = 'source-over'; c.fillStyle = galbe(c); c.fillRect(-9, -9, 18, 18); c.globalCompositeOperation = 'destination-in'; corps(); c.restore()
          reporter(ctx, c)
        } else {
          const niveau = entre(fond('bouteille'), bord('bouteille'), 0.84), remous = Math.exp(-Math.max(0, t - 0.5) * 1.6) * Math.sin(t * 13)
          dessinerLiquide(ctx, images, { verre: 'bouteille', niveau, teinte: () => teinte, vague: { pente: 0.03 * remous, creux: 0, ride: 0 }, t })
          poserVerrePlein(ctx, images, 'bouteille', niveau)
        }
        ctx.restore()
      })
    },
  }
}

/** Le milkshake passe du verre au gobelet : dôme pour la chantilly, couvercle plat sinon. */
export async function emporterMilkshake(m: Milkshake): Promise<Depart> {
  const creme = m.dessus.includes('chantilly'), couvercle = creme ? 'couvercle-dome' : 'couvercle-plat'
  const images = { ...await chargerBlender(), ...await chargerGarnitures(), ...await chargerImages(['gobelet', 'gobelet-corps', 'gobelet-nom', 'filets-gobelet', couvercle, ...SUPPORT]) }
  const vue: Vue = creme ? [6.5, 2.75] : [5.2, 1.95], ferme = 0.85, pique = 1.3, debut = 1.7
  return {
    duree: debut + CALAGE,
    geste: t => t < ferme ? 'à emporter' : t < pique ? 'le couvercle' : t < debut ? 'la paille' : t < debut + CALAGE ? 'bien calé !' : undefined,
    dessiner: (ctx, t) => {
      if (t < 0.55) dessinerPreparation(ctx, images, m, dureeMilkshake(m), passage(0, 0.55, t))
      caler(ctx, images, t, debut, vue, (leve, nu) => {
        ctx.save(); cadrer(ctx, vue, (1 - passage(0.1, 0.7, t)) * vue[0], -leve)
        dessinerGobelet(ctx, images, m, t - pique, nu)
        couvrir(ctx, images[couvercle], bord('gobelet'), t - ferme, creme ? 2.6 : 2.2, creme ? 0.6 : 0)
        ctx.restore()
      })
    },
  }
}
