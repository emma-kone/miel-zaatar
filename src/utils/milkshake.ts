import { LIQUIDES, type Liquide, type Verre } from '@/constants/boissons'
import { AJOUTS, DESSUS, PARFUMS, type Milkshake } from '@/constants/milkshakes'
import { bord, borne, calque, chargerImages, COS, dessinerFilet, dessinerImpact, dessinerLiquide, dessinerSol, entre, fond, hasard, hauteur, imprimerNom, interieur, melanger, passage, poser, poserVerre, poserVerrePlein, rayon, reporter, rvb, SIN, type Images } from './liquide'
import { charger } from './pizza'
import { atelierPhoto } from './vignette'

type Ctx = CanvasRenderingContext2D

const GLACES = import.meta.glob<string>('@/assets/ateliers/glace/{vanille,chocolat,fraise}.webp', { eager: true, query: '?url', import: 'default' })
const PORTIONS = import.meta.glob<string>('@/assets/ateliers/gaufre/portions/{banane,fraise}.webp', { eager: true, query: '?url', import: 'default' })
const adresse = (fichiers: Record<string, string>, nom: string) => Object.entries(fichiers).find(([c]) => c.endsWith(`/${nom}.webp`))![1]
export const imagePortion = (id: string) => adresse(PORTIONS, id), imageBoule = (id: string) => adresse(GLACES, id)

const FIXES = ['bol', 'bol-corps', 'socle', 'lames', 'couvercle', 'verre-shake', 'verre-shake-corps', 'surface-lisse', 'surface-mousse', 'paille', 'filets', 'dose', 'biscuits']
const GARNIS = ['douille', 'cerise', 'vermicelles', 'miettes', 'sauce-chocolat', 'sauce-caramel', 'sauce-fraise', ...Array.from({ length: 10 }, (_, k) => `creme-0${k}`)]
export const chargerBlender = async (): Promise<Images> => ({
  ...await chargerImages(FIXES),
  ...Object.fromEntries(await Promise.all([...PARFUMS.map(async p => [p.id, await charger(imageBoule(p.id))] as const), ...['banane', 'fraise'].map(async n => [`portion-${n}`, await charger(imagePortion(n))] as const)])),
})
export const chargerGarnitures = () => chargerImages(GARNIS)

export const melange = ({ parfums, ajouts }: Milkshake) => melanger([
  { liquide: LIQUIDES.lait, part: 0.45 },
  ...[...PARFUMS.filter(p => parfums.includes(p.id)), ...AJOUTS.filter(a => ajouts.includes(a.id))].map(({ couleur, part }) => ({ liquide: { couleur, opacite: 1 }, part })),
])
const SAUCES: Record<string, Liquide> = { chocolat: { couleur: [78, 34, 16], opacite: 1 }, caramel: { couleur: [196, 112, 28], opacite: 1 }, fraise: { couleur: [178, 12, 34], opacite: 1 } }
const sauceDe = (m: Milkshake) => m.dessus.find(d => d.startsWith('coulis-'))?.slice(7)

/* ---------- Ce qui tient dans le bol ---------- */

type Morceau = { cle: string; image: string; largeur: number; centre: number; x: number; z: number; rang: number }
/** Les ingrédients empilés au fond du bol, dans l'ordre où ils tombent. */
export function morceaux({ parfums, ajouts }: Milkshake): Morceau[] {
  let z = 0.36
  const pile: Morceau[] = []
  const empiler = (cle: string, image: string, largeur: number, centre: number, haut: number) => { const n = pile.length; pile.push({ cle, image, largeur, centre, x: (n % 2 ? 0.08 : -0.06), z, rang: n }); z += haut }
  parfums.forEach(p => empiler(p, p, 2.45, 0, 0.56))
  if (ajouts.includes('banane')) empiler('banane', 'portion-banane', 1.15, 0.2, 0.36)
  if (ajouts.includes('fraises')) empiler('fraises', 'portion-fraise', 1.15, 0.2, 0.36)
  if (ajouts.includes('lotus')) empiler('lotus', 'biscuits', 1.25, 0.26, 0.42)
  if (ajouts.includes('nutella')) empiler('nutella', 'dose', 1.25, 0.16, 0.36)
  return pile
}
function dessinerMorceau(ctx: Ctx, images: Images, m: Morceau, x: number, y: number, taille = 1, tour = 0) {
  const img = images[m.image], l = m.largeur * taille, h = l * img.height / img.width
  ctx.save(); ctx.translate(x, y); ctx.rotate(tour); ctx.drawImage(img, -l / 2, -m.centre * taille - h / 2, l, h); ctx.restore()
}

/** Le blender ouvert pendant qu'on compose. `chutes` : de combien chaque ingrédient est encore en l'air. */
export function dessinerBlender(ctx: Ctx, images: Images, m: Milkshake, chutes: Record<string, number>) {
  const L = ctx.canvas.width, px = L / COMPOSE.largeur
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, L, L)
  ctx.save(); ctx.setTransform(px, 0, 0, px, L / 2, L / 2 + COMPOSE.centre * px)
  dessinerSocle(ctx, images)
  poserVerre(ctx, { ...images, bol: images.lames }, 'bol')
  morceaux(m).forEach(p => dessinerMorceau(ctx, images, p, p.x, -p.z * SIN - (chutes[p.cle] ?? 0)))
  poserVerre(ctx, images, 'bol')
  ctx.restore()
}
function dessinerSocle(ctx: Ctx, images: Images) { ctx.save(); ctx.translate(0, 1.42 * SIN); dessinerSol(ctx, 1.06); ctx.restore(); poser(ctx, images.socle, 2.6, -0.7) }

/* ---------- La préparation, du lait à la paille ---------- */

const COMPOSE = { largeur: 5.6, centre: 0.75, x: 0 }
const T = { lait: 0.1, finLait: 1.2, couvercle: 1.15, mixe: 1.65, finMixe: 4.1, ouvre: 4.15, leve: 4.45, verse: 5.35, finVerse: 7.25, repart: 7.35, creme: 7.9, finCreme: 9.3 }
/** Les étapes d'après la crème n'existent que si on les a choisies. */
function fin(m: Milkshake) {
  const creme = m.dessus.includes('chantilly'), base = creme ? T.finCreme : T.repart + 0.4, sauce = base + 0.05, semis = sauce + (sauceDe(m) ? 0.75 : 0), cerise = semis + (m.dessus.some(d => d === 'vermicelles' || d === 'miettes') ? 0.55 : 0), paille = cerise + (m.dessus.includes('cerise') ? 0.35 : 0)
  return { creme, sauce, semis, cerise, paille, duree: paille + 1.1 }
}
export const dureeMilkshake = (m: Milkshake) => fin(m).duree
export function gesteMilkshake(m: Milkshake, t: number) {
  const f = fin(m)
  return t < T.couvercle ? 'le lait bien froid' : t < T.ouvre ? 'on mixe' : t < T.repart ? 'on verse' : f.creme && t < f.sauce ? 'la chantilly' : t < f.semis && sauceDe(m) ? 'le coulis' : t < f.paille ? 'la touche finale' : 'et la paille !'
}
/** Un ingrédient choisi reste un instant en suspension au-dessus du bol, puis y tombe et rebondit à peine. */
export function hauteurChute(age: number) {
  const s = age - 0.42, h = 2.35
  if (s < 0) return h + 0.05 * Math.sin(age * 9) + 0.5 * (1 - passage(0, 0.25, age))
  const sol = Math.sqrt(h / 5.5), apres = s - sol
  return apres < 0 ? h - 5.5 * s * s : 0.16 * Math.exp(-apres * 6) * Math.abs(Math.sin(apres * 11))
}

const X_BOL = 3.1, VERRE = 'verre-shake', NIVEAU_BOL = 0.62, NIVEAU_VERRE = 0.93
/** Un cylindre qui tourne : une bande de traînées glisse derrière la paroi du bol. */
let trainees: { cle: string; toile: HTMLCanvasElement } | undefined
function bandeDe(a: Liquide, b: Liquide) {
  const cle = [...a.couleur, ...b.couleur].join()
  if (trainees?.cle === cle) return trainees.toile
  const toile = document.createElement('canvas'), c = toile.getContext('2d')!
  toile.width = 512; toile.height = 256; c.lineCap = 'round'
  c.fillStyle = rvb(a.couleur.map((v, k) => (v + b.couleur[k]) / 2)); c.fillRect(0, 0, 512, 256)
  for (let i = 0; i < 90; i++) {
    const y = hasard(i) * 256, l = 60 + hasard(i + 3) * 260, x = hasard(i + 6) * 512
    c.strokeStyle = rvb(i % 2 ? a.couleur : b.couleur, 0.3 + 0.5 * hasard(i + 8)); c.lineWidth = 2 + 14 * hasard(i + 2) ** 2
    for (const d of [-512, 0, 512]) { c.beginPath(); c.moveTo(x + d, y); c.bezierCurveTo(x + d + l / 3, y + 26 * (hasard(i + 1) - 0.5), x + d + l * 0.66, y + 40 * (hasard(i + 5) - 0.3), x + d + l, y + 34 * (hasard(i + 4) - 0.2)); c.stroke() }
  }
  trainees = { cle, toile }
  return toile
}
const tambour = document.createElement('canvas')
/** La bande enroulée derrière la paroi, `tour` en tours : serrée sur les bords, large au milieu. */
function enrouler(bande: HTMLCanvasElement, tour: number) {
  const n = tambour.width = 96, c = tambour.getContext('2d')!
  tambour.height = 128
  for (let i = 0; i < n; i++) c.drawImage(bande, (Math.asin(2 * (i + 0.5) / n - 1) / Math.PI * 0.5 + 1.25 + 1000 - tour) % 1 * 500, 0, 8, 256, i, 0, 1, 128)
  return tambour
}

const VUE_CREME = { largeur: 5.9, centre: 2.4 }, VUE_SIMPLE = { largeur: 5, centre: 2.1 }
/** Le nom de chaque couche du verre servi et sa hauteur dans l'image (%), de haut en bas, sans que deux noms se touchent. */
export function anatomie({ parfums, ajouts, dessus }: Milkshake) {
  const { largeur, centre } = dessus.includes('chantilly') ? VUE_CREME : VUE_SIMPLE, H = bord(VERRE), creme = (H * POSE_CREME + 0.06) * SIN
  const hauteurs: Record<string, number> = { cerise: creme + 1.35, vermicelles: creme + 0.95, miettes: creme + 0.95, chantilly: creme + 0.3 }
  let dernier = -Infinity
  return [
    ...DESSUS.filter(d => dessus.includes(d.id)).map(d => ({ nom: d.nom, h: hauteurs[d.id] ?? (dessus.includes('chantilly') ? creme + 0.7 : H * 0.8) })),
    { nom: `Glace ${PARFUMS.filter(p => parfums.includes(p.id)).map(p => p.mot).join(' et ')}`, h: H * 0.62 }, ...AJOUTS.filter(a => ajouts.includes(a.id)).map((a, i) => ({ nom: a.nom, h: H * (0.48 - 0.1 * i) })),
  ].sort((a, b) => b.h - a.h).map(({ nom, h }) => { dernier = Math.max((largeur / 2 + centre - h) / largeur * 100, dernier + 6.5); return { nom, haut: dernier } })
}

export function dessinerPreparation(ctx: Ctx, images: Images, m: Milkshake, t: number, decale = 0) {
  const L = ctx.canvas.width, f = fin(m), shake = melange(m), nomSauce = sauceDe(m)
  // le regard va du blender au verre
  const glisse = passage(T.ouvre - 0.1, T.leve + 0.75, t), rapproche = passage(T.repart - 0.1, T.creme + 0.4, t)
  const vue = f.creme ? VUE_CREME : VUE_SIMPLE, largeur = entre(entre(COMPOSE.largeur, 8.2, glisse), vue.largeur, rapproche), centre = entre(entre(COMPOSE.centre, 2.55, glisse), vue.centre, rapproche), regard = entre(entre(X_BOL, 1.15, glisse), 0, rapproche), px = L / largeur
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, L, L)
  ctx.save(); ctx.setTransform(px, 0, 0, px, L / 2 - regard * px - decale * L, L / 2 + centre * px)

  const mixe = passage(T.mixe, T.mixe + 0.35, t) * (1 - passage(T.finMixe - 0.35, T.finMixe, t)), tremble = mixe * 0.014
  if (t < T.creme + 0.4) { ctx.save(); ctx.translate(X_BOL + tremble * Math.sin(t * 91), tremble * Math.sin(t * 77)); if (glisse < 1 || t < T.creme) dessinerSocle(ctx, images); ctx.restore() }
  if (t > T.ouvre - 0.2) dessinerVerre(ctx, images, m, t, f, shake, nomSauce)
  if (t < T.creme + 0.4) dessinerBol(ctx, images, m, t, mixe, tremble, shake)
  ctx.restore()
}

function dessinerBol(ctx: Ctx, images: Images, m: Milkshake, t: number, mixe: number, tremble: number, shake: Liquide) {
  const H = bord('bol'), R = rayon('bol', H), leve = passage(T.leve, T.leve + 0.7, t) * (1 - passage(T.repart, T.creme + 0.2, t)), angle = entre(0, 0.62, passage(T.leve + 0.4, T.verse, t)) + entre(0, 0.9, borne((t - T.verse) / (T.finVerse - T.verse))) - 1.52 * passage(T.repart - 0.05, T.repart + 0.45, t)
  // le bec du bol vient au-dessus du verre et n'en bouge plus pendant qu'on verse
  const becX = entre(X_BOL - R, 0.42, leve), becY = entre(-H * SIN, -(bord(VERRE) + 0.95) * SIN, leve)
  const lait = 0.36 * passage(T.lait + 0.15, T.finLait, t), monte = passage(T.mixe, T.finMixe, t), fondu = passage(T.mixe + 0.1, T.mixe + 1.15, t), homogene = passage(T.mixe + 0.2, T.finMixe - 0.5, t)
  const niveau = hauteur('bol', entre(lait, NIVEAU_BOL, monte)), secousse = mixe * Math.sin(t * 60), vidange = t > T.leve + 0.35

  if (!vidange) {
    ctx.save(); ctx.translate(becX + R + tremble * Math.sin(t * 91), becY + H * SIN + tremble * Math.sin(t * 77))
    poserVerre(ctx, { ...images, bol: images.lames }, 'bol')
    const pile = morceaux(m), tourne = Math.max(0, t - T.mixe)
    const poserPile = () => pile.forEach(p => {
      if (fondu >= 1) return
      const o = p.rang * 2.1 + tourne * (6 + 9 * mixe), rho = 0.34 * passage(0, 0.4, tourne), flotte = passage(p.z, p.z + 0.5, niveau) * 0.1
      dessinerMorceau(ctx, images, p, entre(p.x, Math.cos(o) * rho, passage(0, 0.3, tourne)), -(p.z + flotte) * SIN + Math.sin(o) * rho * COS + 0.05 * Math.sin(o * 1.7), 1 - 0.75 * fondu, tourne * 3 * (p.rang % 2 ? 1 : -1))
    })
    poserPile()
    if (lait > 0) {
      const bande = homogene < 1 || mixe > 0 ? bandeDe({ couleur: LIQUIDES.lait.couleur as [number, number, number], opacite: 1 }, shake) : null
      dessinerLiquide(ctx, images, {
        verre: 'bol', niveau, t, teinte: () => melanger([{ liquide: LIQUIDES.lait, part: 1 - fondu + 0.001 }, { liquide: shake, part: fondu + 0.001 }]),
        vague: { pente: 0.03 * secousse, creux: 0.09 * mixe + 0.02 * Math.sin(t * 15) * (t < T.finLait + 0.3 ? 1 : 0), ride: 0.03 * mixe }, surface: { image: 'mousse', force: monte },
        motif: bande && monte > 0 ? (c, haut, bas) => {
          c.globalCompositeOperation = 'source-over'; c.globalAlpha = Math.max(0.16 * mixe, 0.85 * (1 - homogene) * passage(0, 0.2, monte))
          c.drawImage(enrouler(bande, tourne * 1.1), -R * 1.02, haut - 0.3, R * 2.04, bas - haut + 0.35)
          c.globalAlpha = 1
        } : undefined,
      })
      // tant qu'ils ne sont pas broyés, les ingrédients restent visibles dans le lait
      if (fondu < 1) { ctx.save(); ctx.globalAlpha = 0.42 * (1 - fondu); poserPile(); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(-9, -99, 18, 99 - niveau * SIN - 0.02); ctx.clip(); poserPile(); ctx.restore() }
      if (mixe > 0.02) tourbillon(ctx, rayon('bol', niveau), -niveau * SIN, t, mixe, shake)
      eclabousser(ctx, niveau, shake, monte)
    }
    const debutY = -4.6 * SIN, chute = (s: number) => entre(debutY, -Math.max(niveau, fond('bol') + 0.1) * SIN, borne(s / 0.18) ** 2)
    if (t > T.lait && t < T.finLait + 0.2) {
      dessinerFilet(ctx, { x: -0.3, depart: { x: -0.3, y: debutY }, haut: chute(t - T.finLait), bas: chute(t - T.lait), largeur: 0.2, liquide: LIQUIDES.lait, t })
      if (lait > 0.01) dessinerImpact(ctx, { x: -0.3, y: -niveau * SIN, r: rayon('bol', niveau), liquide: LIQUIDES.lait, age: t - T.lait - 0.18, reste: Math.max(0, t - T.finLait) })
    }
    poserVerrePlein(ctx, images, 'bol', lait > 0 ? niveau : 0)
    const pose = passage(T.couvercle, T.couvercle + 0.32, t) * (1 - passage(T.ouvre - 0.05, T.ouvre + 0.35, t))
    if (pose > 0) { ctx.save(); ctx.globalAlpha = passage(0, 0.35, pose); ctx.translate(0, -(H + 0.03) * SIN - (1 - pose) * 2.2); poser(ctx, images.couvercle, 2.4 * (R + 0.05) / 0.965, 0.1); ctx.restore() }
    ctx.restore()
    return
  }

  /* on verse : le bol tourne autour de son bec, le liquide reste à l'horizontale */
  ctx.save(); ctx.globalAlpha = 1 - passage(T.creme, T.creme + 0.35, t)
  const c = calque(ctx), pencher = (k: Ctx) => { k.translate(becX, becY); k.rotate(-angle); k.translate(R, H * SIN) }
  const repere = c.getTransform(), auCentre = { x: becX + R * Math.cos(angle) + (H - niveau) * SIN * Math.sin(angle), y: becY - R * Math.sin(angle) + (H - niveau) * SIN * Math.cos(angle) }
  const reste = 1 - passage(T.finVerse - 0.1, T.finVerse + 0.15, t), ligne = Math.max(becY + 0.03, auCentre.y), verse = angle > 0.3 && ligne < becY + 0.12
  if (reste > 0) {
    c.save(); pencher(c); c.clip(interieur('bol')); poserVerre(c, images, 'bol', '-corps'); c.setTransform(repere)
    c.globalCompositeOperation = 'multiply'; c.fillStyle = rvb(shake.couleur); c.fillRect(-99, -99, 198, 198)
    c.globalCompositeOperation = 'destination-in'; c.beginPath(); for (let i = 0; i <= 40; i++) { const x = becX - 1 + i * 0.14; c.lineTo(x, ligne + 0.014 * Math.sin(x * 6 - t * 12)) } c.lineTo(99, 99); c.lineTo(-99, 99); c.fill()
    c.restore(); reporter(ctx, c)
    // le dessus du liquide, d'une paroi à l'autre
    const [g, d] = corde(becX, becY, angle, ligne), demi = (d - g) / 2
    if (demi > 0.02) {
      ctx.save(); pencher(ctx); ctx.clip(interieur('bol')); ctx.setTransform(repere)
      ctx.beginPath(); ctx.ellipse((g + d) / 2, ligne, demi, demi * COS * Math.max(0.25, Math.cos(angle)), 0, 0, 7)
      const clair = ctx.createLinearGradient(g, 0, d, 0); clair.addColorStop(0, rvb(shake.couleur.map(v => entre(v, 255, 0.42)))); clair.addColorStop(1, rvb(shake.couleur.map(v => entre(v, 255, 0.12))))
      ctx.fillStyle = clair; ctx.fill(); ctx.strokeStyle = 'rgb(255 255 255 / .35)'; ctx.lineWidth = 0.014; ctx.stroke(); ctx.restore()
    }
  }
  const depart = { x: becX - 0.02, y: becY + 0.02 }, arrivee = -Math.max(niveauVerre(t), fond(VERRE) + 0.1) * SIN, chute = (s: number) => entre(depart.y, arrivee, borne(s / 0.24) ** 2)
  if (t > T.verse && t < T.finVerse + 0.3 && (verse || t > T.finVerse - 0.5)) dessinerFilet(ctx, { x: 0.06, depart, haut: chute(t - T.finVerse), bas: chute(t - T.verse), largeur: 0.3 - 0.16 * passage(T.finVerse - 0.7, T.finVerse, t), liquide: shake, t })
  pencher(ctx); voile(ctx, images, shake); poserVerre(ctx, images, 'bol'); ctx.restore()
}
/** Où l'horizontale `y` rencontre les parois du bol penché de `angle` autour de son bec. */
function corde(becX: number, becY: number, angle: number, y: number) {
  const H = bord('bol'), R = rayon('bol', H), xs: number[] = []
  for (const cote of [-1, 1]) {
    let avant: [number, number] | undefined
    for (let i = 0; i <= 40; i++) {
      const z = entre(fond('bol') + 0.02, H, i / 40), dx = cote * rayon('bol', z) + R, dy = (H - z) * SIN
      const p: [number, number] = [becX + dx * Math.cos(angle) + dy * Math.sin(angle), becY - dx * Math.sin(angle) + dy * Math.cos(angle)]
      if (avant && (avant[1] - y) * (p[1] - y) <= 0) xs.push(entre(avant[0], p[0], (y - avant[1]) / (p[1] - avant[1] || 1)))
      avant = p
    }
  }
  return xs.length > 1 ? [Math.min(...xs), Math.max(...xs)] : [0, 0]
}
/** Ce qui reste collé aux parois du bol. */
function voile(ctx: Ctx, images: Images, { couleur }: Liquide) {
  const c = calque(ctx)
  c.save(); poserVerre(c, images, 'bol', '-corps'); c.globalCompositeOperation = 'multiply'; c.fillStyle = rvb(couleur); c.fillRect(-9, -9, 18, 18); c.globalCompositeOperation = 'destination-in'; poserVerre(c, images, 'bol', '-corps')
  const g = c.createLinearGradient(0, -hauteur('bol', 0.78) * SIN, 0, 0); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(0.2, 'rgb(0 0 0 / .3)'); g.addColorStop(1, 'rgb(0 0 0 / .16)'); c.fillStyle = g; c.fillRect(-9, -9, 18, 18); c.restore()
  reporter(ctx, c)
}
function tourbillon(ctx: Ctx, r: number, y: number, t: number, force: number, { couleur }: Liquide) {
  ctx.save(); ctx.translate(0, y + 0.05 * force); ctx.scale(1, COS); ctx.beginPath(); ctx.arc(0, 0, r * 0.97, 0, 7); ctx.clip()
  const g = ctx.createRadialGradient(0, r * 0.18, 0, 0, 0, r), sombre = couleur.map(v => v * 0.5)
  g.addColorStop(0, rvb(sombre, 0.75 * force)); g.addColorStop(0.45, rvb(sombre, 0.28 * force)); g.addColorStop(1, rvb(sombre, 0)); ctx.fillStyle = g; ctx.fillRect(-r, -r, 2 * r, 2 * r)
  for (let k = 0; k < 4; k++) { ctx.strokeStyle = k % 2 ? rvb(sombre, 0.3 * force) : `rgb(255 255 255 / ${0.42 * force})`; ctx.lineWidth = 0.05; ctx.beginPath(); for (let i = 0; i <= 26; i++) { const s = i / 26, o = t * 19 + k * Math.PI / 2 - s * 4.5; ctx.lineTo(Math.cos(o) * s * r, Math.sin(o) * s * r) } ctx.stroke() }
  ctx.restore()
}
/** Des gouttes projetées sur le haut du bol, qui y restent. */
function eclabousser(ctx: Ctx, niveau: number, { couleur }: Liquide, monte: number) {
  for (let i = 0; i < 26; i++) {
    if (monte < 0.15 + 0.7 * hasard(i)) continue
    const z = niveau + 0.08 + 0.75 * hasard(i + 60) ** 2, x = (hasard(i + 80) * 2 - 1) * rayon('bol', z) * 0.92, l = 0.012 + 0.03 * hasard(i + 90)
    ctx.fillStyle = rvb(couleur, 0.85); ctx.beginPath(); ctx.ellipse(x, -z * SIN, l, l * 1.5, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgb(255 255 255 / .5)'; ctx.beginPath(); ctx.arc(x - l * 0.3, -z * SIN - l * 0.5, l * 0.28, 0, 7); ctx.fill()
  }
}

/* ---------- Le verre et ses garnitures ---------- */

const niveauVerre = (t: number, verre: Verre = VERRE) => hauteur(verre, NIVEAU_VERRE * borne((t - T.verse - 0.24) / (T.finVerse - T.verse - 0.1)) ** 0.85)
const TOURS = 4.2, H_CREME = 1.05, POSE_CREME = 0.93
function dessinerVerre(ctx: Ctx, images: Images, m: Milkshake, t: number, f: ReturnType<typeof fin>, shake: Liquide, nomSauce?: string, verre: Verre = VERRE, nu = false) {
  const filets = { [verre]: images[verre === VERRE ? 'filets' : `filets-${verre}`] }, niveau = niveauVerre(t, verre), plein = t > T.verse + 0.26, H = bord(verre), r = rayon(verre, niveau), coule = t > T.verse + 0.24 && t < T.finVerse ? 1 : Math.exp(-Math.max(0, t - T.finVerse) * 3)
  ctx.save(); ctx.translate(-(1 - passage(T.ouvre - 0.1, T.leve + 0.5, t)) * 5, 0)
  if (!nu) dessinerSol(ctx, 0.62, plein ? { ...shake, opacite: 1.2 } : undefined)
  if (nomSauce) { // le coulis tapisse le verre avant qu'on le remplisse
    const c = calque(ctx); c.save(); poserVerre(c, filets, verre); c.globalCompositeOperation = 'multiply'; c.fillStyle = rvb(SAUCES[nomSauce].couleur); c.fillRect(-9, -9, 18, 18); c.globalCompositeOperation = 'destination-in'; poserVerre(c, filets, verre); c.restore()
    if (!plein) reporter(ctx, c)
  }
  const pailleT = borne((t - f.paille) / 0.4), pailleY = -(1 - pailleT ** 2) * 3.6, [x, pied] = verre === VERRE ? [f.creme ? 0.24 : -0.06, H - 1.95] : f.creme ? [-0.36, 1.45] : [-0.38, 0.55]
  const paille = () => { if (t < f.paille || !images.paille) return; ctx.save(); ctx.translate(x, -pied * SIN + pailleY); poser(ctx, images.paille, 4.2, 1.85); ctx.restore() }
  if (plein) {
    dessinerLiquide(ctx, images, { verre, niveau, t, teinte: () => shake, surface: { image: 'mousse', force: 0.8 }, vague: { pente: 0.02 * coule * Math.sin(t * 11), creux: 0.022 * coule * Math.sin(t * 16), ride: 0.008 * coule } })
    if (t < T.finVerse + 0.8) dessinerImpact(ctx, { x: 0.06, y: -niveau * SIN, r, liquide: shake, age: t - T.verse - 0.26, reste: Math.max(0, t - T.finVerse) })
    if (nomSauce) { const c = calque(ctx); c.save(); poserVerre(c, filets, verre); c.globalCompositeOperation = 'multiply'; c.fillStyle = rvb(SAUCES[nomSauce].couleur); c.fillRect(-9, -9, 18, 18); c.globalCompositeOperation = 'destination-in'; poserVerre(c, filets, verre); c.restore(); ctx.save(); ctx.globalAlpha = 0.9; reporter(ctx, c); ctx.restore() }
  }
  poserVerrePlein(ctx, images, verre, plein ? niveau : 0)
  imprimerNom(ctx, images, verre, shake)

  // la paille est piquée derrière la crème
  if (t > f.paille) { ctx.save(); ctx.beginPath(); ctx.rect(-9, -99, 18, 99 - niveau * SIN + 0.04); ctx.clip(); paille(); ctx.restore() }
  if (images['creme-00'] && f.creme && t > T.creme) {
    const u = passage(T.creme + 0.25, T.finCreme - 0.25, t) , k = u * 10, y0 = -(H * POSE_CREME + 0.06) * SIN
    ctx.save(); ctx.translate(0, y0)
    const couche = (nom: string) => poser(ctx, images[nom], 2.5, 0.62)
    if (k > 0.02) { const i = Math.min(9, Math.floor(k)); if (i) couche(`creme-0${i - 1}`); 
      if (u >= 1) couche('creme-09')
      else { // la crème n'apparaît que là où la douille vient de passer
        const o = (v: number) => v * TOURS * 2 * Math.PI, axe = -(0.1 + H_CREME * u ** 1.05) * SIN, eventail = new Path2D()
        eventail.moveTo(0, axe)
        for (let j = 0; j <= 12; j++) { const a = entre(o(i / 10) - 0.12, o(u), j / 12); eventail.lineTo(3 * Math.cos(a), axe - 3 * COS * Math.sin(a)) }
        ctx.save(); ctx.clip(eventail); couche(`creme-0${i}`); ctx.restore()
      }
    }
    if (nomSauce && t > f.sauce) {
      const s = passage(f.sauce + 0.15, f.sauce + 0.75, t)
      ctx.save(); ctx.beginPath(); ctx.rect(-2, -4, 4, 4 - (0.16 + H_CREME) * SIN - 0.12 + s * 1.5); ctx.clip(); couche(`sauce-${nomSauce}`); ctx.restore()
      const pointe = -(0.16 + H_CREME) * SIN, haut = -3.4, tombe = (d: number) => entre(haut, pointe, borne(d / 0.16) ** 2)
      if (s < 1) dessinerFilet(ctx, { x: 0, depart: { x: 0.02, y: haut }, haut: tombe(t - f.sauce - 0.5), bas: tombe(t - f.sauce), largeur: 0.13, liquide: SAUCES[nomSauce], t })
    }
    for (const n of ['vermicelles', 'miettes'] as const) if (m.dessus.includes(n) && t > f.semis) {
      // semés en pluie, tranche par tranche
      for (let i = 0; i < 6; i++) { const d = borne((t - f.semis - i * 0.05) / 0.3); if (!d) continue; ctx.save(); ctx.translate(0, -(1 - d * d) * 1.7); ctx.beginPath(); for (let j = i; j < 24; j += 6) ctx.rect(-1.25 + j * 2.5 / 24, -2.2, 2.5 / 24, 3); ctx.clip(); ctx.globalAlpha = Math.min(1, d * 2); couche(n); ctx.restore() }
    }
    if (m.dessus.includes('cerise') && t > f.cerise) { const d = borne((t - f.cerise) / 0.34), tasse = 0.05 * Math.exp(-Math.max(0, t - f.cerise - 0.34) * 8) * Math.sin((t - f.cerise - 0.34) * 24) * (d === 1 ? 1 : 0); ctx.save(); ctx.translate(-0.05, -(H_CREME + 0.22) * SIN - (1 - d * d) * 2.6 + tasse); poser(ctx, images.cerise, 1.2, 0.2); ctx.restore() }
    const present = passage(T.creme, T.creme + 0.25, t) * (1 - passage(T.finCreme - 0.2, T.finCreme + 0.15, t))
    if (present > 0) { const o = u * TOURS * 2 * Math.PI, d = 0.6 * (1 - u) ** 0.8; ctx.save(); ctx.translate(d * Math.cos(o), -(0.3 + H_CREME * u ** 1.05) * SIN - d * COS * Math.sin(o) - (1 - present) * 3.4); ctx.rotate(0.1); poser(ctx, images.douille, 3.2, 1.3); ctx.restore() }
    ctx.restore()
  }
  ctx.restore()
}

/** Le même milkshake, fini, dans un gobelet à emporter. `paille` : depuis combien de temps elle est piquée (s). */
export function dessinerGobelet(ctx: Ctx, images: Images, m: Milkshake, paille: number, nu: boolean) {
  const f = fin(m)
  dessinerVerre(ctx, images, m, f.duree, { ...f, paille: f.duree - paille }, melange(m), sauceDe(m), 'gobelet', nu)
}

export async function photographierMilkshake(m: Milkshake) {
  const images = { ...await chargerBlender(), ...await chargerGarnitures() }
  return atelierPhoto(ctx => dessinerPreparation(ctx, images, m, dureeMilkshake(m)))
}
