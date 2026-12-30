import { vignette } from './vignette'
import reperes from '@/constants/crepe-reperes.json'
import { CREPES, GARNITURES, prixCarte, TARTINADES, type Recette, type Taille } from '@/constants/crepes'
import { charger } from './pizza'

/* ---------- Prix ---------- */

export const reconnaitre = ({ tartinade, garnitures }: Recette, taille: Taille) => CREPES.find(({ recette: r, suppose }) => !(suppose && taille === 'petite') &&
  r.tartinade === tartinade && r.garnitures.length === garnitures.length && r.garnitures.every(g => garnitures.includes(g)))

export function prixDe(recette: Recette, taille: Taille) {
  const connue = reconnaitre(recette, taille)
  if (connue) return prixCarte(connue.nom, taille)
  const depart = TARTINADES.find(t => t.id === recette.tartinade)?.carte ?? 'Crêpe beurre sucre'
  return GARNITURES.filter(g => recette.garnitures.includes(g.id)).reduce((total, g) => total + g.supplement, prixCarte(depart, taille))
}

export const decrire = ({ tartinade, garnitures }: Recette) =>
  [...TARTINADES.filter(t => t.id === tartinade), ...GARNITURES.filter(g => garnitures.includes(g.id))].map(({ nom }) => nom.toLowerCase().replace('nutella', 'Nutella').replace('lotus', 'Lotus')).join(', ')

/* ---------- Images : un calque transparent par ingrédient, calculés dans la même scène ---------- */

export const FORMAT = { largeur: 640, hauteur: 550 }
/** Images du film : la crêpe est roulée à `ROULEE`, sa boîte est fermée à `FIN`. */
export const ROULEE = 24, FIN = 55, CADENCE = 1000 / 18
const adresse = (calque: string, k: number) => `/film/crepe/${calque}/${String(k).padStart(3, '0')}.webp`

/** Du fond vers le dessus : le miel coule sur les fruits. */
const calques = ({ tartinade, garnitures }: Recette) => ['crepe', ...(tartinade ? [tartinade] : []), ...GARNITURES.map(g => g.id).filter(g => garnitures.includes(g))]

export type Calques = { nom: string; image: HTMLImageElement }[]
export const imagesA = (recette: Recette, k: number): Promise<Calques> => Promise.all(
  calques(recette).filter(nom => nom === 'crepe' || k <= ROULEE).map(async nom => ({ nom, image: await charger(adresse(nom, k)) })))
export const chargerFilm = (recette: Recette) => Promise.all(Array.from({ length: FIN + 1 }, (_, k) => imagesA(recette, k)))

/* ---------- Dessin ---------- */

const POSE = 420, DECALAGE = 38, ETALEMENT = 750
export const DUREE_POSE = Math.max(ETALEMENT, POSE + 11 * DECALAGE)
const POSITIONS: Partial<Record<string, number[][]>> = reperes
const adoucir = (t: number) => 1 - (1 - t) ** 3

/** Superpose les calques. `ages` donne l'âge (ms) de ce qui vient d'être ajouté : on étale la tartinade, le miel coule, le reste tombe morceau par morceau. */
export function dessinerCrepe(ctx: CanvasRenderingContext2D, images: Calques, ages: Partial<Record<string, number>> = {}) {
  const { width: L, height: H } = ctx.canvas
  ctx.clearRect(0, 0, L, H)
  for (const { nom, image } of images) {
    const age = ages[nom] ?? Infinity, positions = POSITIONS[nom]
    if (age >= DUREE_POSE) { ctx.drawImage(image, 0, 0, L, H); continue }
    if (!positions) {
      const t = adoucir(Math.min(1, age / ETALEMENT))
      ctx.save()
      ctx.beginPath()
      if (nom === 'miel') ctx.rect(0, 0, L, H * (0.15 + 0.7 * t))
      else ctx.ellipse(L / 2, H * 0.5, L * 0.46 * t, H * 0.44 * t, 0, 0, Math.PI * 2)
      ctx.clip()
      ctx.drawImage(image, 0, 0, L, H)
      ctx.restore()
      continue
    }
    positions.forEach(([x, y, r], i) => {
      const t = Math.min(1, Math.max(0, (age - i * DECALAGE) / POSE))
      if (!t) return
      const cote = 2 * r * FORMAT.largeur, echelle = L / FORMAT.largeur, reste = (1 - t) ** 2
      const taille = cote * echelle * (1 + reste * 0.7 - Math.sin(Math.PI * t) * 0.06)
      ctx.globalAlpha = Math.min(1, t * 3)
      ctx.drawImage(image, x * FORMAT.largeur - cote / 2, y * FORMAT.hauteur - cote / 2, cote, cote, x * L - taille / 2, y * H - reste * H * 0.3 - taille / 2, taille, taille)
      ctx.globalAlpha = 1
    })
  }
}

/** La crêpe garnie, en vignette pour la commande. */
export async function photographier(recette: Recette) {
  const toile = document.createElement('canvas')
  toile.width = FORMAT.largeur; toile.height = FORMAT.hauteur
  dessinerCrepe(toile.getContext('2d')!, await imagesA(recette, 0))
  return vignette(toile)
}
