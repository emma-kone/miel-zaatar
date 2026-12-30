import type { Liquide, Surface, Verre } from '@/constants/boissons'
import verres from '@/constants/verres.json'
import { charger } from './pizza'

/*
 * Dessin d'un liquide dans la vaisselle calculée par `rendu-3d/boissons/scene.py`. Unités de scène, y vers le bas, sol à y = 0 :
 * la caméra, sans perspective, regarde à 70° de la verticale, donc une hauteur z monte de z * SIN et un cercle s'aplatit de COS.
 */
const ANGLE = 70 * Math.PI / 180
export const SIN = Math.sin(ANGLE), COS = Math.cos(ANGLE)
type Ctx = CanvasRenderingContext2D
export type Images = Record<string, HTMLImageElement>

const URLS = Object.fromEntries(Object.entries(import.meta.glob<string>('@/assets/boissons/*.webp', { eager: true, query: '?url', import: 'default' })).map(([c, url]) => [c.split('/').pop()!.replace('.webp', ''), url]))
export const image = (nom: string) => URLS[nom]
export const chargerImages = async (noms: string[]): Promise<Images> => Object.fromEntries(await Promise.all([...new Set(noms)].map(async n => [n, await charger(URLS[n])] as const)))

/* ---------- Petites courbes ---------- */

export const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const entre = (a: number, b: number, k: number) => a + (b - a) * k
/** 0 avant `a`, 1 après `b`, en douceur. */
export const passage = (a: number, b: number, t: number) => { const x = borne((t - a) / (b - a)); return x * x * (3 - 2 * x) }
/** Tirage constant pour l'indice `i` : la même éclaboussure à chaque image. */
export const hasard = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x) }

/* ---------- Couleur ---------- */

type Rvb = readonly number[]
export const rvb = (c: Rvb, a = 1) => `rgb(${c.map(v => Math.round(borne(v, 0, 255))).join(' ')} / ${a})`
const eclaircir = (c: Rvb, k: number) => c.map(v => entre(v, 255, k))
const assombrir = (c: Rvb, k: number) => c.map(v => v * k)
/** La même couleur traversée par la lumière : plus vive, sans blanchir. */
/** La mousse : plus claire, mais de la même teinte (vers le blanc, un café deviendrait gris). */
const mousser = (c: Rvb, force: number) => c.map(v => entre(v, 255 * (v / 255) ** 0.75, force))
const illuminer = (c: Rvb) => c.map(v => v * 1.65 + 12)
/** Mélange de pigments : on moyenne ce qu'ils absorbent, pas leur lumière. Café et lait donnent un beige, pas un gris. */
export function melanger(parts: { liquide: Liquide; part: number }[]): Liquide {
  const total = parts.reduce((n, p) => n + p.part, 0) || 1, moyenne = (f: (l: Liquide) => number) => parts.reduce((n, p) => n + f(p.liquide) * p.part, 0) / total
  return { couleur: [0, 1, 2].map(k => Math.exp(moyenne(l => Math.log(l.couleur[k] + 1))) - 1) as Liquide['couleur'], opacite: moyenne(l => l.opacite) }
}
export const fondre = (a: Liquide, b: Liquide, k: number) => melanger([{ liquide: a, part: 1 - k }, { liquide: b, part: k }])

/* ---------- Vaisselle ---------- */

/** Le même arrondi que la fonction `lisse` de la scène 3D : [rayon, hauteur] du fond vers le bord. */
function arrondir(points: number[][], n = 60) {
  const t = [0]
  points.slice(1).forEach((p, i) => t.push(t[i] + Math.hypot(p[0] - points[i][0], p[1] - points[i][1])))
  const pente = (i: number, j: number) => {
    if (i === 0 || i === t.length - 1) { const a = i ? i - 1 : 0; return (points[a + 1][j] - points[a][j]) / (t[a + 1] - t[a]) }
    const g = t[i] - t[i - 1], d = t[i + 1] - t[i]
    return (g * g * points[i + 1][j] + (d * d - g * g) * points[i][j] - d * d * points[i - 1][j]) / (g * d * (g + d))
  }
  return Array.from({ length: n }, (_, q) => {
    const u = q / (n - 1) * t[t.length - 1], k = Math.max(0, Math.min(t.length - 2, t.findIndex(v => v >= u) - 1)), h = t[k + 1] - t[k], s = (u - t[k]) / h
    return [0, 1].map(j => (2 * s ** 3 - 3 * s ** 2 + 1) * points[k][j] + (s ** 3 - 2 * s ** 2 + s) * h * pente(k, j) + (3 * s ** 2 - 2 * s ** 3) * points[k + 1][j] + (s ** 3 - s ** 2) * h * pente(k + 1, j))
  })
}
const PROFILS = Object.fromEntries(Object.entries(verres).map(([nom, v]) => [nom, arrondir(v.interieur)])) as Record<Verre, number[][]>
export function rayon(verre: Verre, z: number) {
  const p = PROFILS[verre], i = p.findIndex(q => q[1] >= z)
  return i < 0 ? p[p.length - 1][0] : i === 0 ? p[0][0] : entre(p[i - 1][0], p[i][0], borne((z - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1)))
}
export const fond = (verre: Verre) => verres[verre].interieur[1][1]
export const bord = (verre: Verre) => verres[verre].interieur.at(-1)![1]
/** Hauteur du liquide quand le verre est rempli à `part` (0 à 1). */
export const hauteur = (verre: Verre, part: number) => entre(fond(verre), bord(verre), part)

/** Le contour intérieur du verre jusqu'à la hauteur `jusqua`, pour y enfermer un liquide. */
export function interieur(verre: Verre, jusqua = Infinity) {
  const p = PROFILS[verre].filter((q, i) => i < 3 || q[1] <= jusqua), chemin = new Path2D(), [r, z] = p[p.length - 1], bas = p.findIndex(q => q[0] > 0.45 * r)
  chemin.ellipse(0, -z * SIN, r, r * COS, 0, Math.PI, 0)
  p.slice(bas).reverse().forEach(q => chemin.lineTo(q[0], -q[1] * SIN))
  chemin.ellipse(0, -p[bas][1] * SIN, p[bas][0], p[bas][0] * COS, 0, 0, Math.PI)
  p.slice(bas).forEach(q => chemin.lineTo(-q[0], -q[1] * SIN))
  return chemin
}

/** Pose une image carrée de `largeur` unités, son centre à la hauteur `centre` au-dessus de l'origine. */
export const poser = (ctx: Ctx, img: HTMLImageElement, largeur: number, centre = 0) => ctx.drawImage(img, -largeur / 2, -centre - largeur / 2, largeur, largeur)
export const poserVerre = (ctx: Ctx, images: Images, verre: Verre, suffixe = '') => poser(ctx, images[verre + suffixe], ...verres[verre].cadre as [number, number])
/** Un verre rempli jusqu'à `niveau` : devant le liquide, on ne voit plus de la paroi que ses reflets. */
export function poserVerrePlein(ctx: Ctx, images: Images, verre: Verre, niveau: number) {
  if (niveau <= fond(verre) + 0.02) return poserVerre(ctx, images, verre)
  const dedans = interieur(verre, niveau), dehors = new Path2D()
  dehors.rect(-9, -9, 18, 18); dehors.addPath(dedans)
  ctx.save(); ctx.clip(dehors, 'evenodd'); poserVerre(ctx, images, verre); ctx.restore()
  ctx.save(); ctx.clip(dedans); ctx.globalAlpha = 0.34; poserVerre(ctx, images, verre); ctx.restore()
}

/* ---------- Liquide ---------- */

const calques = new WeakMap<HTMLCanvasElement, Ctx>()
/** Une toile de travail de la taille de l'écran, vide et cadrée comme lui. */
export function calque(ctx: Ctx) {
  let c = calques.get(ctx.canvas)
  if (!c) { c = document.createElement('canvas').getContext('2d')!; calques.set(ctx.canvas, c) }
  if (c.canvas.width !== ctx.canvas.width || c.canvas.height !== ctx.canvas.height) { c.canvas.width = ctx.canvas.width; c.canvas.height = ctx.canvas.height }
  c.resetTransform(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1
  c.clearRect(0, 0, c.canvas.width, c.canvas.height)
  c.setTransform(ctx.getTransform())
  return c
}
export function reporter(ctx: Ctx, c: Ctx) { ctx.save(); ctx.resetTransform(); ctx.drawImage(c.canvas, 0, 0); ctx.restore() }

/** `pente` et `creux` : la surface penchée et bombée (unités) ; `tourbillon` : 0 à 1. */
export type Vague = { pente: number; creux: number; ride: number }
export const CALME: Vague = { pente: 0, creux: 0, ride: 0 }
export type Contenu = {
  verre: Verre; niveau: number
  /** La couleur à chaque hauteur, de 0 (fond) à 1 (surface). */
  teinte: (h: number) => Liquide
  surface?: { image: Surface; force: number }
  vague?: Vague; t: number
  /** Peint sur le corps avant l'ombrage (le tourbillon du blender). */
  motif?: (c: Ctx, haut: number, bas: number) => void
}

const relief = ({ pente, creux, ride }: Vague, u: number, t: number) => pente * u + creux * Math.cos(Math.PI * u) + ride * Math.sin(3 * Math.PI * u - t * 9)
function anneau(r: number, y: number, vague: Vague, t: number, de = Math.PI, a = 3 * Math.PI) {
  const points: [number, number][] = []
  for (let i = 0; i <= 40; i++) { const o = entre(de, a, i / 40), u = Math.cos(o); points.push([r * u, y + r * COS * Math.sin(o) + relief(vague, u, t)]) }
  return points
}
const tracer = (points: [number, number][], suite?: (c: Path2D) => void) => { const c = new Path2D(); points.forEach(p => c.lineTo(...p)); suite?.(c); c.closePath(); return c }
const IMAGES_TEINTES = ['lisse', 'mousse']

export function dessinerLiquide(ctx: Ctx, images: Images, { verre, niveau, teinte, surface, vague = CALME, t, motif }: Contenu) {
  const bas = fond(verre), corps = images[`${verre}-corps`], r = rayon(verre, niveau), y = -niveau * SIN, sol = -bas * SIN + rayon(verre, bas + 0.05) * COS
  if (niveau <= bas + 0.01) return
  const haut = teinte(1)
  ctx.save()
  if (corps) {
    const c = calque(ctx), degrade = c.createLinearGradient(0, sol, 0, y), voile = c.createLinearGradient(0, sol, 0, y)
    for (let i = 0; i <= 10; i++) { const l = teinte(i / 10); degrade.addColorStop(i / 10, rvb(l.couleur)); voile.addColorStop(i / 10, `rgb(0 0 0 / ${l.opacite})`) }
    c.save()
    c.clip(tracer(anneau(r * 1.03, y, vague, t, Math.PI, 2 * Math.PI), p => { p.lineTo(9, 9); p.lineTo(-9, 9) }))
    poserVerre(c, images, verre, '-corps')
    // un liquide limpide n'a pas d'ombre propre : la lumière le traverse
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgb(255 255 255 / ${borne(1.62 - haut.opacite * 1.32, 0, 0.9)})`; c.fillRect(-9, -9, 18, 18)
    c.globalCompositeOperation = 'multiply'; c.fillStyle = degrade; c.fillRect(-9, -9, 18, 18)
    motif?.(c, y, sol)
    const R = rayon(verre, entre(bas, niveau, 0.5)) * 1.05, bords = c.createLinearGradient(-R, 0, R, 0), fonce = rvb(assombrir(haut.couleur, 0.35), haut.opacite < 0.96 ? 0.75 * haut.opacite : 0.38), rien = rvb(haut.couleur, 0)
    ;[[0, fonce], [0.16, rien], [0.86, rien], [1, fonce]].forEach(([k, col]) => bords.addColorStop(k as number, col as string))
    c.globalCompositeOperation = 'source-over'; c.fillStyle = bords; c.fillRect(-9, -9, 18, 18)
    if (haut.opacite < 0.96) {
      const lueur = c.createRadialGradient(R * 0.25, sol - R * 0.5, 0, R * 0.25, sol - R * 0.5, R * 1.5)
      lueur.addColorStop(0, rvb(illuminer(haut.couleur), 0.8)); lueur.addColorStop(1, rvb(haut.couleur, 0))
      c.fillStyle = lueur; c.fillRect(-9, -9, 18, 18)
    }
    c.globalCompositeOperation = 'destination-in'; poserVerre(c, images, verre, '-corps'); c.fillStyle = voile; c.fillRect(-9, -9, 18, 18)
    c.restore()
    reporter(ctx, c)
  } else {
    // tasse opaque : on ne voit que ce que laisse passer l'ouverture
    const H = bord(verre), ouverture = new Path2D()
    ouverture.ellipse(0, -H * SIN, rayon(verre, H) - 0.005, (rayon(verre, H) - 0.005) * COS, 0, 0, 7)
    ctx.clip(ouverture)
  }
  // la surface
  const c = calque(ctx), dessus = (nom: Surface) => { c.save(); c.transform(1, vague.pente / r, 0, 1, 0, y + vague.creux * 0.4); poser(c, images[`surface-${nom}`], 2.2 * r * 1.01); c.restore() }
  c.save(); c.clip(tracer(anneau(r * 1.01, y, vague, t)))
  const calquer = (nom: Surface, force: number) => { c.globalAlpha = force; dessus(nom); c.globalAlpha = 1 }
  calquer('lisse', 1)
  if (surface && surface.force > 0 && IMAGES_TEINTES.includes(surface.image)) calquer(surface.image, surface.force)
  c.globalCompositeOperation = 'multiply'; c.fillStyle = rvb(surface?.image === 'mousse' ? mousser(haut.couleur, surface.force) : eclaircir(haut.couleur, 0.06)); c.fillRect(-9, -9, 18, 18)
  c.globalCompositeOperation = 'source-over'
  if (surface && surface.force > 0 && !IMAGES_TEINTES.includes(surface.image)) calquer(surface.image, surface.force)
  const reflet = c.createLinearGradient(-r, y - r * COS, r * 0.5, y + r * COS)
  reflet.addColorStop(0.1, 'rgb(255 255 255 / .3)'); reflet.addColorStop(0.45, 'rgb(255 255 255 / 0)'); reflet.addColorStop(1, 'rgb(30 8 0 / .12)')
  c.fillStyle = reflet; c.fillRect(-9, -9, 18, 18)
  c.restore()
  ctx.globalAlpha = haut.opacite < 0.96 ? 0.25 + haut.opacite * 0.65 : 1
  reporter(ctx, c)
  ctx.globalAlpha = 1
  // le ménisque accroche la lumière
  ctx.strokeStyle = `rgb(255 255 255 / ${0.18 + 0.3 * (1 - haut.opacite)})`; ctx.lineWidth = 0.014
  ctx.stroke(tracer(anneau(r * 0.99, y, vague, t)))
  ctx.restore()
}

const CERISE = 'rgb(139 19 37)'
/** Le nom imprimé sur un gobelet : crème sur une boisson foncée, cerise sur une claire. */
export function imprimerNom(ctx: Ctx, images: Images, verre: Verre, { couleur: [r, v, b] }: Liquide) {
  if (!images[`${verre}-nom`]) return
  const c = calque(ctx), nom = () => poserVerre(c, images, verre, '-nom')
  c.save(); nom()
  if (0.3 * r + 0.59 * v + 0.11 * b > 165) { c.globalCompositeOperation = 'source-in'; c.fillStyle = CERISE; c.fillRect(-9, -9, 18, 18) }
  c.restore(); reporter(ctx, c)
}

/* ---------- Filet versé, éclaboussures ---------- */

export type Filet = { x: number; depart: { x: number; y: number }; haut: number; bas: number; largeur: number; liquide: Liquide; t: number }
/** Un filet qui tombe de `depart` jusqu'à `x` : il s'affine en accélérant et ondule à peine. `haut` et `bas` : ce qu'on en voit. */
export function dessinerFilet(ctx: Ctx, { x, depart, haut, bas, largeur, liquide: { couleur, opacite }, t }: Filet) {
  if (bas - haut < 0.02) return
  const n = 70, course = Math.max(0.2, bas - depart.y), gauche: [number, number][] = [], droite: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const y = entre(haut, bas, i / n), chute = borne((y - depart.y) / course), l = largeur / 2 * Math.max(0.55, (1 + 5 * chute) ** -0.32) * (1 + 0.06 * Math.sin(y * 7 - t * 26)), milieu = entre(depart.x, x, Math.sqrt(chute)) + Math.sin(y * 3.1 + t * 13) * 0.012 * chute
    gauche.push([milieu - l, y]); droite.unshift([milieu + l, y])
  }
  const c = calque(ctx), xs = [...gauche, ...droite].map(p => p[0]), chemin = tracer([...gauche, ...droite])
  // le volume du filet suit son axe : on l'ombre tranche par tranche
  c.save(); c.clip(chemin)
  for (let i = 0; i < n; i++) {
    const [g, y0] = gauche[i], d = droite[n - i][0], degrade = c.createLinearGradient(g, 0, d, 0)
    ;([[0, 0.7], [0.22, 0.97], [0.62, 1], [1, 0.72]] as const).forEach(([k, f]) => degrade.addColorStop(k, rvb(assombrir(couleur, f))))
    degrade.addColorStop(0.34, rvb(eclaircir(couleur, 0.5)))
    c.fillStyle = degrade; c.fillRect(Math.min(...xs) - 0.1, y0 - 0.005, Math.max(...xs) - Math.min(...xs) + 0.2, (bas - haut) / n + 0.02)
  }
  c.restore()
  ctx.save(); ctx.globalAlpha = borne(opacite + 0.25); reporter(ctx, c); ctx.restore()
}

/** Gouttes et cercles autour du point d'impact. `age` : temps depuis le début du versement ; `reste` : temps écoulé depuis sa fin. */
export function dessinerImpact(ctx: Ctx, { x, y, r, liquide, age, reste }: { x: number; y: number; r: number; liquide: Liquide; age: number; reste: number }) {
  if (age < 0 || reste > 0.9) return
  ctx.save()
  const surface = new Path2D()
  surface.ellipse(0, y, r, r * COS, 0, 0, 7)
  ctx.save(); ctx.clip(surface); ctx.lineWidth = 0.026
  for (let k = 0; k < 4; k++) {
    const ne = age - k * 0.18 - Math.floor((age - k * 0.18) / 0.72) * 0.72
    if (age < k * 0.18 || ne < reste) continue
    // chaque rond a sa crête éclairée et son creux
    const d = 0.06 + ne * r * 1.3, force = 1 - ne / 0.72
    for (const [ecart, couleur] of [[0, `rgb(255 255 255 / ${0.2 * force})`], [0.022, rvb(assombrir(liquide.couleur, 0.4), 0.16 * force)]] as const) { ctx.strokeStyle = couleur; ctx.beginPath(); ctx.ellipse(x, y + ecart * 0.5, d + ecart, (d + ecart) * COS, 0, 0, 7); ctx.stroke() }
  }
  ctx.restore()
  for (let k = 0; k < 16; k++) {
    const periode = 0.5, tour = Math.floor((age - k * 0.031) / periode), ne = age - k * 0.031 - tour * periode, i = k + tour * 31
    if (tour < 0 || ne < reste) continue
    const vx = (hasard(i) - 0.5) * 1.5, vy = 1 + hasard(i + 9) * 1.5, gx = x + vx * ne, gy = y - vy * ne + 7 * ne * ne
    if (gy > y || Math.abs(gx) > r * 0.92) continue
    const taille = 0.008 + 0.018 * hasard(i + 4)
    ctx.fillStyle = rvb(liquide.couleur, borne(liquide.opacite + 0.3)); ctx.beginPath(); ctx.arc(gx, gy, taille, 0, 7); ctx.fill()
    ctx.fillStyle = 'rgb(255 255 255 / .55)'; ctx.beginPath(); ctx.arc(gx - taille * 0.3, gy - taille * 0.35, taille * 0.3, 0, 7); ctx.fill()
  }
  ctx.restore()
}

/** L'ombre au sol, et la lumière que le liquide y colore quand le verre est transparent. */
export function dessinerSol(ctx: Ctx, r: number, lueur?: Liquide) {
  const tache = (x: number, y: number, l: number, couleur: string) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, COS + 0.04)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, l), fin = couleur.replace(/\/ [\d.]+\)/, '/ 0)')
    g.addColorStop(0, couleur); g.addColorStop(0.55, couleur.replace(/\/ ([\d.]+)\)/, (_, a) => `/ ${+a * 0.55})`)); g.addColorStop(1, fin); ctx.fillStyle = g; ctx.fillRect(-l, -l, 2 * l, 2 * l); ctx.restore()
  }
  tache(0.12, 0.04, r * 1.7, 'rgb(53 18 26 / .3)'); tache(0.02, 0.02, r * 1.12, 'rgb(53 18 26 / .4)')
  if (lueur) tache(r * 0.75, 0.05, r * 0.95, rvb(eclaircir(lueur.couleur, 0.25), 0.5 * (1.15 - lueur.opacite * 0.6)))
}
