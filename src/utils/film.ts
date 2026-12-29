/** Nombre d'intervalles du film ordinateur ; le mobile n'en charge qu'une image sur deux. */
export const IMAGES = 192
/** Images gardées décodées devant et derrière la position, en plus de quelques repères sur tout le film. */
const AVANCE = 16
const RETRAIT = 4
const TELECHARGEMENTS = 10
const GROSSIER = 8

export const adresse = (film: string, image: number, mobile: boolean) => `${import.meta.env.BASE_URL}film/${film}${mobile ? '-m' : ''}/${String(image).padStart(3, '0')}.webp`

/** Charge un film pré-rendu et fond ses images entre elles selon un avancement de 0 à 1. `pas` : une image calculée sur `pas` (le double sur mobile) ; `derniere` : dernière image du film. */
export function chargerFilm(film: string, toile: HTMLCanvasElement, mobile: boolean, surImage: () => void, pas = 1, derniere = IMAGES) {
  const finesse = mobile ? 2 * pas : pas
  const ctx = toile.getContext('2d')!
  const fichiers = new Map<number, Blob>(), decodees = new Map<number, ImageBitmap>(), enCours = new Set<number>()
  const economie = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  const demandees = new Set<number>(), file: number[] = []
  let arrete = false, fin = !!economie, position = 0, actives = 0

  /** Ajoute une image sur k : du plus grossier au plus fin, le film est jouable très tôt. */
  const demander = (k: number) => { for (let i = 0; i <= derniere; i += k) if (!demandees.has(i)) { demandees.add(i); file.push(i) } }

  const proches = () => {
    const pas = fin && !economie ? finesse : GROSSIER
    return [...fichiers.keys()].filter(i => i % (2 * GROSSIER) === 0 || (i >= position - Math.max(RETRAIT * pas, GROSSIER) && i <= position + Math.max(AVANCE * pas, 2 * GROSSIER)))
      .sort((a, b) => Math.abs(a - position) - Math.abs(b - position))
  }
  const decoder = () => {
    const utiles = new Set(proches())
    for (const [i, image] of decodees) if (!utiles.has(i)) { image.close(); decodees.delete(i) }
    for (const i of utiles) {
      if (decodees.has(i) || enCours.has(i)) continue
      enCours.add(i)
      createImageBitmap(fichiers.get(i)!).then(image => {
        if (arrete) return image.close()
        decodees.set(i, image)
        surImage()
      }).catch(() => { fichiers.delete(i) }).finally(() => { enCours.delete(i) })
    }
  }
  const telecharger = async () => {
    actives++
    for (let i = file.shift(); i !== undefined && !arrete; i = file.shift()) {
      try {
        const reponse = await fetch(adresse(film, i, mobile))
        if (!reponse.ok) continue
        fichiers.set(i, await reponse.blob())
        decoder()
      } catch { /* image manquante : ses voisines la remplacent */ }
    }
    actives--
  }
  const lancer = () => { while (actives < TELECHARGEMENTS && file.length) void telecharger() }
  demander(GROSSIER)
  lancer()

  /** Les deux images prêtes qui encadrent la position. Sans image avant elle, rien : le film ne doit jamais montrer la suite en avance. */
  const encadrer = () => {
    let avant = -1, apres = Infinity
    for (const i of decodees.keys()) {
      if (i <= position) avant = Math.max(avant, i)
      if (i >= position) apres = Math.min(apres, i)
    }
    return [avant, apres === Infinity ? avant : apres]
  }
  return {
    /** Renvoie false tant qu'aucune image n'est prête à cette position. */
    dessiner(p: number) {
      position = p * IMAGES
      decoder()
      const [a, b] = encadrer()
      const avant = decodees.get(a), apres = decodees.get(b)
      if (!avant || !apres) return false
      const cote = Math.min(960, Math.round(toile.clientWidth * Math.min(2, devicePixelRatio)))
      if (toile.width !== cote) toile.width = toile.height = cote
      const part = a === b ? 0 : (position - a) / (b - a)
      ctx.globalCompositeOperation = 'copy'
      ctx.globalAlpha = 1 - part
      ctx.drawImage(avant, 0, 0, cote, cote)
      if (part > 0) {
        ctx.globalCompositeOperation = 'lighter'
        ctx.globalAlpha = part
        ctx.drawImage(apres, 0, 0, cote, cote)
      }
      ctx.globalCompositeOperation = 'source-over'
      return true
    },
    /** Charge toutes les images, sauf en mode économie de données. */
    affiner() {
      if (fin) return
      fin = true
      for (let k = GROSSIER / 2; k >= finesse; k /= 2) demander(k)
      lancer()
    },
    arreter() {
      arrete = true
      for (const image of decodees.values()) image.close()
      decodees.clear()
    },
  }
}
