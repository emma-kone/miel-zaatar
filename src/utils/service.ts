import { LIQUIDES, type Boisson, type Liquide, type NomLiquide, type Verre } from '@/constants/boissons'
import { atelierPhoto } from './vignette'
import { bord, borne, chargerImages, COS, dessinerFilet, dessinerImpact, dessinerLiquide, dessinerSol, entre, fond, fondre, hasard, hauteur, imprimerNom, melanger, passage, poser, poserVerre, poserVerrePlein, rayon, rvb, SIN, type Images } from './liquide'

type Ctx = CanvasRenderingContext2D
/** Cadrage de chaque verre : largeur de scène montrée, hauteur du centre. */
const VUES: Record<Verre, [number, number]> = { 'tasse-expresso': [2.7, 0.62], tasse: [3.8, 0.78], 'verre-the': [2.7, 0.86], verre: [4, 1.55], 'verre-shake': [5, 1.9], bol: [5, 1.5], gobelet: [5, 1.9], 'tasse-carton': [4.2, 1.2], bouteille: [5, 1.8] }

export function imagesDe({ verre, surface = 'lisse', glacons, bulles, paille, garniture }: Boisson) {
  return [verre, ...(verre === 'gobelet' ? ['gobelet-nom'] : []), 'surface-lisse', ...(verre.startsWith('tasse') ? [] : [`${verre}-corps`]), `surface-${bulles ? 'mousse' : surface}`, ...(glacons ? ['glacon-0', 'glacon-1', 'glacon-2'] : []), ...(paille ? ['paille'] : []), ...(garniture ? [garniture] : [])]
}

const ARRIVEE = 0.6, CHUTE = 0.2
/** Les moments du service (s) : chaque versement a son début et sa fin, le lait commence avant que le café ait fini. */
export function deroule({ couches, glacons }: Boisson) {
  let debut = ARRIVEE + (glacons ? 0.55 : 0.05)
  const versements = couches.map(({ liquide, part }) => { const v = { liquide: LIQUIDES[liquide], part, debut, fin: debut + CHUTE + 0.75 + part * 1.35 }; debut = v.fin - 0.12; return v })
  const coule = versements.at(-1)!.fin
  return { versements, coule, duree: coule + 1.3 }
}
export const dureeService = (b: Boisson) => deroule(b).duree
const GESTES: Partial<Record<NomLiquide, string>> = { cafe: 'le café', lait: 'le lait', chocolat: 'le chocolat', eau: "l'eau bien fraîche" }
/** Le geste en cours, pour la note à côté du verre. */
export function gesteService(b: Boisson, t: number) {
  const { versements, coule, duree } = deroule(b), rang = versements.findLastIndex(v => t >= v.debut)
  if (t >= duree) return
  if (rang < 0) return b.glacons ? 'les glaçons' : undefined
  if (t < coule) return GESTES[b.couches[rang].liquide] ?? 'on verse'
  return b.paille ? 'et la paille' : b.surface === 'cacao' ? 'un peu de cacao' : 'servi !'
}

const GLACONS = [{ x: -0.24, repos: 0.32, flotte: 0.12, tour: -0.25 }, { x: 0.25, repos: 0.36, flotte: 0.05, tour: 0.4 }, { x: 0.02, repos: 0.86, flotte: 0.2, tour: 0.9 }]

/** `decale` : le verre qui s'en va vers la gauche, quand un autre arrive. `vue` : [largeur montrée, hauteur du centre]. `leve` : tenu au-dessus du sol. `nu` : sans ombre au sol. */
type Mise = { decale?: number; vue?: readonly [number, number]; leve?: number; nu?: boolean }
/** Dessine le service à l'instant `t` (s). */
export function dessinerService(ctx: Ctx, images: Images, boisson: Boisson, t: number, { decale = 0, vue, leve = 0, nu }: Mise = {}) {
  const { verre, surface = 'lisse', glacons, bulles, vapeur, paille, garniture } = boisson, L = ctx.canvas.width, [largeur, centre] = vue ?? VUES[verre], px = L / largeur, H = bord(verre), base = fond(verre)
  const { versements, coule } = deroule(boisson), fini = Math.max(0, t - coule)
  const arrivee = 1 - passage(0, ARRIVEE, t), x0 = arrivee ** 1.6 * largeur * 0.85 - decale * largeur
  const plein = versements.map(v => v.part * borne((t - v.debut - CHUTE) / (v.fin - v.debut - CHUTE))), part = plein.reduce((a, b) => a + b, 0)
  // la mousse d'un soda monte pendant qu'on verse, puis retombe
  const ecume = bulles ? 0.05 * passage(0, 0.4, part) + 0.09 * passage(0.1, 0.6, part) * Math.exp(-fini * 1.6) : surface === 'mousse' ? 0.03 * passage(0, 0.7, fini) : 0
  const niveau = hauteur(verre, Math.min(0.95, part)), dessus = Math.min(H - 0.06, niveau + ecume), r = rayon(verre, dessus)

  /* couleur : les couches se superposent, puis les remous les fondent */
  const servis = versements.map((v, i) => ({ liquide: v.liquide, part: plein[i] })).filter(v => v.part > 0), tout = servis.length ? melanger(servis) : versements[0].liquide
  const brasse = versements.length > 1 ? passage(versements[1].debut + 0.3, coule + 1, t) : 1
  const couche = (h: number): Liquide => {
    let bas = 0
    for (const [i, v] of servis.entries()) { const fin = bas + v.part / part; if (i === servis.length - 1 || h < fin) { const flou = i ? passage(bas - 0.02, bas + 0.22, h) : 1; return i ? fondre(servis[i - 1].liquide, v.liquide, flou) : v.liquide } bas = fin }
    return tout
  }
  const mousse: Liquide = { couleur: tout.couleur.map((c, k) => entre(c, [252, 238, 216][k], bulles ? 0.68 : 0)) as Liquide['couleur'], opacite: bulles && tout.opacite < 0.5 ? 0.3 : 1 }
  const seuil = ecume > 0.012 ? (niveau - base) / (dessus - base) : 2
  const teinte = (h: number) => h > seuil ? mousse : versements.length > 1 ? fondre(couche(h), tout, brasse) : tout

  /* la surface penche à l'arrivée, danse sous le filet, puis se calme */
  const secoue = Math.exp(-Math.max(0, t - ARRIVEE) * 2.4) * Math.sin(t * 13), sous = versements.some(v => t > v.debut + CHUTE && t < v.fin) ? 1 : Math.exp(-fini * 3)
  const vague = { pente: 0.05 * secoue * r + 0.018 * sous * Math.sin(t * 11), creux: 0.022 * sous * Math.sin(t * 17), ride: 0.009 * sous }

  ctx.save()
  ctx.setTransform(px, 0, 0, px, L / 2 + x0 * px, L / 2 + (centre - leve) * px)
  if (!nu) dessinerSol(ctx, verre === 'tasse' ? 1.12 : verre === 'tasse-expresso' ? 0.78 : rayon(verre, base + 0.2) + 0.05, verre.startsWith('tasse') || !part ? undefined : { ...tout, opacite: Math.max(tout.opacite, 1.2 - part * 2) })

  if (verre.startsWith('tasse')) poserVerre(ctx, images, verre)
  const tomber = (debut: number, haut = 3.4) => { const k = borne((t - debut) / 0.42); return k >= 1 ? 0.035 * Math.exp(-(t - debut - 0.42) * 7) * Math.sin((t - debut - 0.42) * 22) : -(1 - k * k) * haut }
  const PAILLE = coule + 0.35, dessinerPaille = () => { const chute = tomber(PAILLE); if (t < PAILLE) return; ctx.save(); ctx.translate(-0.2, -base * SIN + Math.min(0, chute)); poser(ctx, images.paille, 4.2, 1.85); ctx.restore() }
  const dessinerGlacons = () => GLACONS.forEach((g, i) => {
    const debut = ARRIVEE - 0.1 + i * 0.14, chute = tomber(debut), flotte = passage(-0.05, 0.12, niveau - g.flotte - base - g.repos), z = Math.max(base + g.repos, niveau - 0.06 + g.flotte * 0.6)
    if (t < debut) return
    ctx.save(); ctx.translate(g.x, -z * SIN + Math.min(0, chute) + flotte * 0.018 * Math.sin(t * 2.1 + i * 2)); ctx.rotate(g.tour * (0.4 + 0.6 * flotte) + 0.05 * flotte * Math.sin(t * 1.3 + i)); poser(ctx, images[`glacon-${i}`], 0.98); ctx.restore()
  })
  if (paille) dessinerPaille()
  if (glacons) dessinerGlacons()

  if (part > 0) {
    dessinerLiquide(ctx, images, { verre, niveau: dessus, teinte, vague, t, surface: bulles ? { image: 'mousse', force: passage(0.02, 0.09, ecume) } : { image: surface, force: passage(-0.3, 0.8, fini) * (surface === 'lisse' ? 0 : 1) } })
    if (glacons) { // la glace affleure
      ctx.save(); ctx.beginPath(); ctx.rect(-9, -99, 18, 99 - dessus * SIN + 0.03); ctx.clip(); dessinerGlacons(); ctx.restore()
    }
    if (paille && t > PAILLE) {
      const y = -dessus * SIN, pied = -0.2 + Math.tan(0.17) * (dessus - base)
      ctx.save(); ctx.beginPath(); ctx.rect(-9, -99, 18, 99 + y); ctx.ellipse(pied, y, 0.12, 0.04, 0, 0, 7); ctx.clip(); dessinerPaille(); ctx.restore()
    }
    // le lait dessine des volutes avant de se fondre
    const remous = versements.length > 1 ? passage(versements[1].debut + CHUTE, versements[1].debut + 0.6, t) * (1 - passage(coule, coule + 0.7, t)) : 0
    if (remous > 0.01) {
      ctx.save(); ctx.lineCap = 'round'; ctx.filter = `blur(${px * 0.018}px)`; ctx.strokeStyle = rvb(versements[1].liquide.couleur, 0.75 * remous)
      const cote = verre.startsWith('tasse') ? new Path2D() : null
      if (cote) { cote.ellipse(0, -H * SIN, rayon(verre, H), rayon(verre, H) * COS, 0, 0, 7); ctx.clip(cote) }
      for (let k = 0; k < 2; k++) { ctx.lineWidth = 0.09 - k * 0.03; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const s = i / 24, o = t * 2.8 + k * Math.PI + s * 7, d = (0.1 + 0.75 * s) * r; ctx.lineTo(d * Math.cos(o), -dessus * SIN + d * COS * Math.sin(o)) } ctx.stroke() }
      ctx.restore()
    }
    if (bulles) for (let i = 0; i < 46; i++) {
      const vie = 1.5 + 2 * hasard(i), k = ((t + hasard(i + 50) * vie) % vie) / vie, z = entre(base + 0.05, niveau, k), b = (0.007 + 0.013 * hasard(i + 7)) * (0.6 + 0.6 * k), x = (hasard(i + 20) * 2 - 1) * 0.9 * rayon(verre, z)
      if (z > niveau - 0.03) continue
      ctx.strokeStyle = `rgb(255 255 255 / ${0.6 * passage(0, 0.1, k)})`; ctx.lineWidth = 0.007; ctx.beginPath(); ctx.arc(x + 0.015 * Math.sin(t * 5 + i), -z * SIN, b, 0, 7); ctx.stroke()
    }
  }

  const haut = -centre - largeur / 2 - 0.1
  ctx.save()
  if (verre.startsWith('tasse')) { // la paroi de porcelaine cache ce qui tombe derrière elle
    const visible = new Path2D()
    visible.rect(-9, -99, 18, 99 - H * SIN); visible.ellipse(0, -H * SIN, rayon(verre, H), rayon(verre, H) * COS, 0, 0, 7); ctx.clip(visible)
  }
  versements.forEach((v, i) => {
    if (t < v.debut || t > v.fin + 0.25) return
    const surfaceY = -Math.max(dessus, base + 0.02) * SIN + 0.02, x = (i % 2 ? 0.16 : -0.12) * rayon(verre, H), chute = (s: number) => haut + (surfaceY - haut) * borne(s / CHUTE) ** 2
    dessinerFilet(ctx, { x, depart: { x, y: haut }, haut: chute(t - v.fin), bas: chute(t - v.debut), largeur: 0.17 * Math.sqrt(rayon(verre, H) / 0.7), liquide: v.liquide, t })
    if (part > 0) dessinerImpact(ctx, { x, y: surfaceY - 0.02, r, liquide: v.liquide, age: t - v.debut - CHUTE, reste: Math.max(0, t - v.fin) })
  })

  ctx.restore()

  if (!verre.startsWith('tasse')) poserVerrePlein(ctx, images, verre, part ? dessus : 0)
  imprimerNom(ctx, images, verre, melanger(versements))
  if (paille && t > PAILLE) { ctx.save(); ctx.beginPath(); ctx.rect(-9, -99, 18, 99 - H * SIN); ctx.clip(); dessinerPaille(); ctx.restore() }
  if (garniture) {
    const debut = coule + 0.55, chute = tomber(debut, 2.6), R = rayon(verre, H)
    if (t > debut) {
      ctx.save()
      if (garniture === 'menthe') { ctx.translate(-0.14 * R / 0.7, -dessus * SIN - 0.02 + chute); poser(ctx, images.menthe, verre === 'verre-the' ? 0.95 : 1.35) }
      else if (garniture === 'fraise') { ctx.translate(-R * 0.86, -H * SIN - 0.02 + chute); ctx.rotate(-0.25); poser(ctx, images.fraise, 1.02) }
      else { ctx.translate(-R * 0.92, -H * SIN - 0.08 + chute); poser(ctx, images[garniture], 1.12) }
      ctx.restore()
    }
  }
  if (vapeur && part > 0.3) fumer(ctx, -dessus * SIN, r, t, passage(coule - 0.5, coule + 1.2, t))
  ctx.restore()
}

/** Une vapeur légère : des bouffées floues qui montent en s'élargissant. */
function fumer(ctx: Ctx, y: number, r: number, t: number, force: number) {
  for (let i = 0; i < 16; i++) {
    const vie = 3.4, k = ((t + i * vie / 16) % vie) / vie, taille = r * (0.22 + 0.5 * k), x = Math.sin(i * 2.4 + k * 3.2 + t * 0.35) * r * (0.28 + 0.3 * k), haut = y - k * r * 2.3
    const g = ctx.createRadialGradient(x, haut, 0, x, haut, taille), a = 0.17 * force * Math.sin(Math.PI * k) ** 1.2
    g.addColorStop(0, `rgb(255 255 255 / ${a})`); g.addColorStop(1, 'rgb(255 255 255 / 0)'); ctx.fillStyle = g; ctx.fillRect(x - taille, haut - taille, taille * 2, taille * 2)
  }
}

/** La boisson servie, en vignette pour la commande. */
export async function photographierBoisson(b: Boisson) {
  const images = await chargerImages(imagesDe(b))
  return atelierPhoto(ctx => dessinerService(ctx, images, b, dureeService(b)))
}
