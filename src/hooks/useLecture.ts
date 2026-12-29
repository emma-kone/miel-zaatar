import { useEffect, useEffectEvent, type RefObject } from 'react'

/** Signale où en est le défilement (0 à 1) dans une section épinglée, et si elle est à l'écran. Aucun calcul par image : le film avance seul. */
export function useLecture(ref: RefObject<HTMLElement | null>, surDefilement: (s: number, visible: boolean) => void) {
  const signaler = useEffectEvent(surDefilement)
  useEffect(() => {
    const section = ref.current
    if (!section) return
    let visible = false
    const mesurer = () => {
      const { top, height } = section.getBoundingClientRect(), course = height - window.innerHeight
      signaler(course > 0 ? Math.min(1, Math.max(0, -top / course)) : 0, visible)
    }
    const defiler = () => { if (visible) mesurer() }
    const vue = new IntersectionObserver(([e]) => { visible = e.isIntersecting; mesurer() })
    vue.observe(section)
    window.addEventListener('scroll', defiler, { passive: true })
    return () => { vue.disconnect(); window.removeEventListener('scroll', defiler) }
  }, [ref])
}
