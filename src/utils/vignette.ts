/** Une petite photo carrée, cadrée au plus près du produit : elle est gardée avec sa ligne de commande. */
export function vignette(source: HTMLCanvasElement | HTMLImageElement) {
  const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!, cote = ctx.canvas.width = ctx.canvas.height = 200
  const dessiner = (x: number, y: number, l: number) => { ctx.clearRect(0, 0, cote, cote); ctx.drawImage(source, -x * cote / l, -y * cote / l, source.width * cote / l, source.height * cote / l) }
  const large = Math.max(source.width, source.height)
  dessiner(0, 0, large)
  const { data } = ctx.getImageData(0, 0, cote, cote), xs: number[] = [], ys: number[] = []
  for (let i = 0; i < cote * cote; i++) if (data[i * 4 + 3] > 130) { xs.push(i % cote); ys.push(Math.floor(i / cote)) }
  if (xs.length) {
    const [g, d, h, b] = [xs, ys].flatMap(v => [v.reduce((a, x) => Math.min(a, x)), v.reduce((a, x) => Math.max(a, x))]), l = (Math.max(d - g, b - h) + 1) * 1.12
    dessiner(((g + d + 1 - l) / 2) * large / cote, ((h + b + 1 - l) / 2) * large / cote, l * large / cote)
  }
  return ctx.canvas.toDataURL('image/webp', 0.75)
}
/** Dessine sur une toile hors de la page, puis en fait une vignette. */
export function atelierPhoto(dessiner: (ctx: CanvasRenderingContext2D) => void) {
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.canvas.width = ctx.canvas.height = 600
  dessiner(ctx)
  return vignette(ctx.canvas)
}
