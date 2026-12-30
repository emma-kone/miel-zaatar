import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Une rangée qui défile sans barre visible : bords estompés, flèches à la souris, et l'élément actif (`aria-current`) toujours recentré. */
export function Rail({ etiquette, actif, className = '', children }: { etiquette: string; actif?: string; className?: string; children: ReactNode }) {
  const rangee = useRef<HTMLUListElement>(null), pret = useRef(false)
  const [{ avant, apres }, setReste] = useState({ avant: false, apres: false })

  useEffect(() => {
    const el = rangee.current!
    const mesurer = () => setReste({ avant: el.scrollLeft > 4, apres: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
    const taille = new ResizeObserver(mesurer)
    taille.observe(el)
    el.addEventListener('scroll', mesurer, { passive: true })
    return () => { taille.disconnect(); el.removeEventListener('scroll', mesurer) }
  }, [])

  useEffect(() => {
    const el = rangee.current!, courant = el.querySelector('[aria-current]')
    if (courant) {
      const { left, width } = courant.getBoundingClientRect(), cadre = el.getBoundingClientRect()
      el.scrollBy({ left: left + width / 2 - cadre.left - cadre.width / 2, behavior: !pret.current || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    }
    pret.current = true
  }, [actif])

  const fleche = (sens: -1 | 1, visible: boolean, Icone: typeof ChevronLeft) => (
    <button type="button" tabIndex={-1} aria-hidden onClick={() => rangee.current!.scrollBy({ left: sens * rangee.current!.clientWidth * 0.7, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })}
      className={`absolute top-1/2 z-10 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-card text-encre shadow-[0_4px_16px_rgb(53_18_26/.2)] transition-opacity pointer-fine:grid ${sens < 0 ? 'left-2' : 'right-2'} ${visible ? '' : 'pointer-events-none opacity-0'}`}><Icone aria-hidden className="size-5" /></button>
  )
  return (
    <div className="relative">
      {fleche(-1, avant, ChevronLeft)}
      <ul ref={rangee} aria-label={etiquette} style={{ '--g': +avant, '--d': +apres } as React.CSSProperties}
        className={`flex overflow-x-auto overscroll-x-contain [--debut:0rem] [--bord:3rem] pointer-fine:[--debut:3.25rem] pointer-fine:[--bord:6rem] [mask-image:linear-gradient(90deg,transparent_calc(var(--g)*var(--debut)),#000_calc(var(--g)*var(--bord))_calc(100%-var(--d)*var(--bord)),transparent_calc(100%-var(--d)*var(--debut)))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>{children}</ul>
      {fleche(1, apres, ChevronRight)}
    </div>
  )
}
