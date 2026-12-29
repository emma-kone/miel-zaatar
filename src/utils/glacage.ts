import '@fontsource/pacifico/latin-400.css'
import '@fontsource/pacifico/latin-ext-400.css'

const POLICE = 'Pacifico'
/** Le dessus du gâteau dans l'image (`rendu-3d/mot.py`) : centre du message, et longueur du rayon en travers et vers l'avant. */
const DESSUS = { x: 0.5, y: 0.476, travers: 0.26, avant: 0.209 }
const RAYON_UTILE = 0.82
const TAILLE_MAX = 0.52
const INTERLIGNE = 1.12
const COTE = 1000
/** Zone calculée au pixel près : le dessus du gâteau seulement. */
const ZONE = { x: 220, y: 300, l: 560, h: 330 }
const LUMIERE = [-0.48, -0.52, 0.71]

/** Coupe le texte en n lignes de longueurs proches, sans couper les mots. */
function couper(mots: string[], n: number) {
  const cible = mots.join(' ').length / n, lignes = ['']
  for (const mot of mots) {
    const derniere = lignes[lignes.length - 1]
    if (derniere && lignes.length < n && derniere.length + mot.length / 2 > cible) lignes.push(mot)
    else lignes[lignes.length - 1] = derniere ? `${derniere} ${mot}` : mot
  }
  return lignes
}

/** La plus grande écriture qui tient sur le disque, en 1, 2 ou 3 lignes. Unité : le rayon du gâteau. */
function composer(ctx: CanvasRenderingContext2D, texte: string) {
  const mots = texte.split(/\s+/)
  ctx.font = `100px ${POLICE}`
  return [1, 2, 3].filter(n => n <= mots.length).map(n => {
    const lignes = couper(mots, n)
    let taille = TAILLE_MAX
    const tient = () => lignes.every((ligne, i) => {
      const bord = (Math.abs(i - (lignes.length - 1) / 2) * INTERLIGNE + 0.4) * taille
      return bord < RAYON_UTILE * 0.62 && ctx.measureText(ligne).width / 100 * taille < 2 * Math.sqrt(RAYON_UTILE ** 2 - bord ** 2)
    })
    while (taille > 0.08 && !tient()) taille -= 0.01
    return { lignes, taille }
  }).reduce((a, b) => (b.taille > a.taille ? b : a))
}

/** Flou rapide : trois moyennes glissantes en ligne puis en colonne. */
function flouter(source: Float32Array, l: number, h: number, r: number) {
  let a = source.slice(), b = new Float32Array(source.length)
  const passe = (n: number, m: number, pas: number, saut: number) => {
    for (let j = 0; j < m; j++) {
      let somme = 0
      const o = j * saut
      for (let i = -r; i < n; i++) {
        if (i + r < n) somme += a[o + (i + r) * pas]
        if (i - r - 1 >= 0) somme -= a[o + (i - r - 1) * pas]
        if (i >= 0) b[o + i * pas] = somme / (2 * r + 1)
      }
    }
    [a, b] = [b, a]
  }
  for (let k = 0; k < 3; k++) { passe(l, h, 1, l); passe(h, l, l, 1) }
  return a
}

const pinceau = (l: number, h: number) => Object.assign(document.createElement('canvas'), { width: l, height: h }).getContext('2d', { willReadFrequently: true })!

/** Écrit le message sur le gâteau comme à la poche à douille : crème bombée, reflets et ombre portée. */
export async function ecrireGlacage(toile: HTMLCanvasElement, texte: string, perime: () => boolean) {
  await document.fonts.load(`100px ${POLICE}`, texte)
  if (perime()) return
  const { x: x0, y: y0, l, h } = ZONE, masque = pinceau(l, h)
  const { lignes, taille } = composer(masque, texte)
  masque.setTransform(DESSUS.travers * COTE / 100, 0, 0, DESSUS.avant * COTE / 100, DESSUS.x * COTE - x0, DESSUS.y * COTE - y0)
  masque.font = `${taille * 100}px ${POLICE}`
  masque.textAlign = 'center'
  masque.textBaseline = 'middle'
  masque.lineJoin = 'round'
  masque.lineWidth = taille * 3.5
  masque.fillStyle = masque.strokeStyle = '#fff'
  lignes.forEach((ligne, i) => {
    const y = (i - (lignes.length - 1) / 2) * INTERLIGNE * taille * 100
    masque.fillText(ligne, 0, y)
    masque.strokeText(ligne, 0, y)
  })

  const image = masque.getImageData(0, 0, l, h), px = image.data, plein = new Float32Array(l * h)
  for (let i = 0; i < plein.length; i++) plein[i] = px[i * 4 + 3] / 255
  const fin = flouter(plein, l, h, 1), large = flouter(plein, l, h, 3), ombre = flouter(plein, l, h, 4)
  const hauteur = (i: number) => fin[i] * 1.6 + large[i] * 4.2
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < l - 1; x++) {
    const i = y * l + x, a = plein[i], decale = i - 5 - 6 * l
    const noir = decale > 0 ? Math.min(0.62, ombre[decale] * 0.75) : 0
    if (!a && noir < 0.004) { px[i * 4 + 3] = 0; continue }
    const nx = hauteur(i - 1) - hauteur(i + 1), ny = hauteur(i - l) - hauteur(i + l), n = Math.hypot(nx, ny, 1)
    const jour = Math.max(0, (nx * LUMIERE[0] + ny * LUMIERE[1] + LUMIERE[2]) / n)
    const reflet = Math.max(0, (2 * jour / n - LUMIERE[2])) ** 22 * 0.55
    const clair = 0.56 + 0.56 * jour, alpha = a + noir * (1 - a)
    const teinte = [255, 240, 216].map((c, k) => Math.min(255, c * clair ** (1 + k * 0.22) + 255 * reflet))
    for (let k = 0; k < 3; k++) px[i * 4 + k] = (teinte[k] * a + [22, 7, 4][k] * noir * (1 - a)) / alpha
    px[i * 4 + 3] = alpha * 255
  }
  const ctx = toile.getContext('2d')!
  toile.width = toile.height = COTE
  ctx.putImageData(image, x0, y0)
}
