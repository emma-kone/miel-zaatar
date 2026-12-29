import { useEffect, useEffectEvent, type RefObject } from 'react'

/** Temps (ms) que met le mouvement à rattraper le défilement : assez court pour répondre, assez long pour glisser. */
const INERTIE = 130

/** Donne l'avancement (0 à 1) du défilement dans une section épinglée, lissé de la même façon à 60 ou 120 images par seconde. La boucle s'arrête au repos et hors écran. */
export function useProgression(ref: RefObject<HTMLElement | null>, surAvancement: (p: number) => void) {
  const avancer = useEffectEvent(surAvancement)
  useEffect(() => {
    const section = ref.current
    if (!section) return
    let image = 0, visible = false, p = -1, avant = 0
    const cible = () => {
      const { top, height } = section.getBoundingClientRect()
      const course = height - window.innerHeight
      return course > 0 ? Math.min(1, Math.max(0, -top / course)) : 0
    }
    const boucle = (temps: number) => {
      const c = cible(), ecoule = avant ? Math.min(50, temps - avant) : 16
      avant = temps
      p = p < 0 ? c : p + (c - p) * (1 - Math.exp(-ecoule / INERTIE))
      if (Math.abs(c - p) < 0.0002) p = c
      avancer(p)
      image = visible && p !== c ? requestAnimationFrame(boucle) : 0
      if (!image) avant = 0
    }
    const reveiller = () => { if (visible && !image) image = requestAnimationFrame(boucle) }
    const vue = new IntersectionObserver(([e]) => { visible = e.isIntersecting; reveiller() })
    vue.observe(section)
    window.addEventListener('scroll', reveiller, { passive: true })
    window.addEventListener('resize', reveiller)
    return () => {
      cancelAnimationFrame(image)
      vue.disconnect()
      window.removeEventListener('scroll', reveiller)
      window.removeEventListener('resize', reveiller)
    }
  }, [ref])
}
