import { BOITES, estEnroule, NB_FILM, NB_IMAGES, ROULE, type Boite } from '@/constants/emballages'
import { charger } from './pizza'

/** Ce qu'on emballe : une toile carrée centrée sur le produit. `aplat` : elle est vue de dessus et doit basculer dans la perspective de la boîte. `depart` : cadrage à l'écran avant l'emballage. */
export type Produit = { toile: HTMLCanvasElement | HTMLImageElement; largeur: number; aplat?: boolean; depart: { largeur: number; centre: number } }
type Images = { dos: HTMLImageElement[]; devant: HTMLImageElement[] }

const adresse = (boite: Boite, couche: string, k: number) => `/film/boites/${boite}/${couche}-${String(k).padStart(2, '0')}.webp`
export async function chargerBoite(boite: Boite): Promise<Images> {
  const suite = (couche: string, n: number) => Promise.all(Array.from({ length: n }, (_, k) => charger(adresse(boite, couche, k))))
  const [dos, devant] = await Promise.all([suite('dos', estEnroule(boite) ? NB_FILM : NB_IMAGES), suite('devant', estEnroule(boite) ? NB_FILM : NB_IMAGES - 1)])
  return { dos, devant }
}

/** Durées totales (ms). Boîte : elle arrive, le produit descend dedans, le couvercle se ferme, on se rapproche. Pain : il se replie, puis le papier passe dessous et se referme. */
const DUREE = 2700, DUREE_FILM = 3600
export const dureeDe = (boite: Boite) => estEnroule(boite) ? DUREE_FILM : DUREE
const passage = (a: number, b: number, t: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x) }
const entre = (a: number, b: number, k: number) => a + (b - a) * k

/** Bas du pain une fois rabattu, en part de l'image : la garniture ne dépasse pas dessous. */
const PLI = 0.065
/** Le pain et le papier derrière, la garniture, puis ce qui s'est rabattu dessus. */
function dessinerEnroulement(ctx: CanvasRenderingContext2D, boite: Boite, images: Images | null, garniture: Produit, t: number) {
  const { width: L } = ctx.canvas, { largeur, fermee } = BOITES[boite], recul = passage(0, 450, t), rapproche = passage(3200, DUREE_FILM, t)
  const px = L / entre(entre(garniture.depart.largeur, largeur, recul), fermee.largeur, rapproche), centre = entre(garniture.depart.centre, fermee.centre, recul) * px
  const k = Math.round(ROULE * passage(350, 1550, t) + (NB_FILM - 1 - ROULE) * Math.min(1, Math.max(0, (t - 1700) / 1500)))
  const couche = (image: CanvasImageSource, cote: number) => ctx.drawImage(image, (L - cote * px) / 2, (L - cote * px) / 2 + centre, cote * px, cote * px)
  ctx.clearRect(0, 0, L, L)
  if (images) couche(images.dos[k], largeur)
  ctx.save()
  if (k > 3) { ctx.beginPath(); ctx.rect(0, 0, L, L / 2 + centre + PLI * largeur * px); ctx.clip() }
  couche(garniture.toile, garniture.largeur)
  ctx.restore()
  if (images) couche(images.devant[k], largeur)
}

/** Dessine l'emballage à l'instant `t`, le produit pris entre le dos et le devant de sa boîte (`images` : null tant qu'elles se chargent). */
export function dessinerEmballage(ctx: CanvasRenderingContext2D, boite: Boite, images: Images | null, produit: Produit, t: number) {
  if (estEnroule(boite)) return dessinerEnroulement(ctx, boite, images, produit, t)
  const { width: L } = ctx.canvas, { inclinaison, largeur, haut, fermee } = BOITES[boite], angle = inclinaison * Math.PI / 180
  const recul = passage(0, 600, t), arrivee = passage(250, 900, t), descente = passage(900, 1300, t), fermeture = passage(1300, 2050, t), rapproche = passage(1950, DUREE, t)
  const champ = entre(entre(produit.depart.largeur, largeur, recul), fermee.largeur, rapproche), centre = entre(entre(produit.depart.centre, haut, recul), fermee.centre, rapproche), px = L / champ
  const k = Math.round(fermeture * (NB_IMAGES - 1)), vol = passage(100, 700, t) * (1 - descente)
  const couche = (image: CanvasImageSource, cote: number, x: number, y: number, ecrase = 1) =>
    ctx.drawImage(image, L / 2 + (x - cote / 2) * px, L / 2 + (centre - y - cote * ecrase / 2) * px, cote * px, cote * ecrase * px)

  ctx.clearRect(0, 0, L, L)
  if (images && arrivee) couche(images.dos[k], largeur, (1 - arrivee) * largeur * 1.1, haut)
  if (k === NB_IMAGES - 1) return
  couche(produit.toile, produit.largeur, 0, vol * 0.9, produit.aplat ? entre(1, Math.cos(angle), recul) : 1)
  if (images && descente > 0.5) {
    ctx.globalAlpha = passage(0.5, 0.95, descente)
    couche(images.devant[k], largeur, 0, haut)
    ctx.globalAlpha = 1
  }
}
