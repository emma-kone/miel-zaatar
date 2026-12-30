import { useEffect, type RefObject } from 'react'

export const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Une toile carrée à la densité de l'écran, redessinée à chaque image tant que `dessiner` rend `true`. Changer `dessiner` recommence la scène à zéro. L'horloge s'arrête quand la toile sort de l'écran. */
export function useAnimation(toile: RefObject<HTMLCanvasElement | null>, dessiner: (ctx: CanvasRenderingContext2D, t: number) => boolean) {
  useEffect(() => {
    const canvas = toile.current!, ctx = canvas.getContext('2d')!
    let image = 0, t = 0, hier = 0, visible = false
    const boucle = (maintenant: number) => {
      t += Math.min(0.05, (maintenant - hier) / 1000) // une image en retard ralentit la scène au lieu de la faire sauter
      hier = maintenant
      image = dessiner(ctx, t) && visible ? requestAnimationFrame(boucle) : 0
    }
    const relancer = () => { if (!image && visible) { hier = performance.now(); image = requestAnimationFrame(boucle) } }
    const cadre = new ResizeObserver(() => {
      const cote = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio))
      if (cote && cote !== canvas.width) { canvas.width = canvas.height = cote; relancer() }
    })
    const vue = new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer() })
    cadre.observe(canvas); vue.observe(canvas)
    return () => { cancelAnimationFrame(image); cadre.disconnect(); vue.disconnect() }
  }, [toile, dessiner])
}
