import { useCallback, useEffect, useRef, useState } from 'react'
import { mouvementReduit, useAnimation } from '@/hooks/useAnimation'
import type { Depart } from '@/utils/emporter'
import { Note } from './Note'

/** La boisson part dans son contenant fermé, calée dans son support. `fini` : on montre directement la fin. */
export function EmporterVue({ preparer, fini, onFin }: { preparer: () => Promise<Depart>; fini: boolean; onFin: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const terminer = useRef(onFin)
  const [depart, setDepart] = useState<Depart>()
  const [geste, setGeste] = useState<string>()
  useEffect(() => { terminer.current = onFin }, [onFin])

  useEffect(() => {
    let perime = false
    preparer().then(d => { if (!perime) setDepart(d) }).catch(erreur => { console.error('Emballage non dessiné :', erreur); if (!perime) terminer.current() })
    return () => { perime = true }
  }, [preparer])

  useAnimation(toile, useCallback((ctx: CanvasRenderingContext2D, temps: number) => {
    if (!depart) return false
    const t = fini || mouvementReduit() ? depart.duree : Math.min(depart.duree, temps)
    ctx.resetTransform(); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    depart.dessiner(ctx, t)
    setGeste(depart.geste(t))
    if (!fini && t >= depart.duree) terminer.current()
    return t < depart.duree
  }, [depart, fini]))

  return <div className="@container relative"><canvas ref={toile} aria-hidden className="aspect-square w-full" /><Note texte={geste} /></div>
}
