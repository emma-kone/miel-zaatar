import { useCallback, useEffect, useRef, useState } from 'react'
import type { Boisson } from '@/constants/boissons'
import { mouvementReduit, useAnimation } from '@/hooks/useAnimation'
import { chargerImages, passage, type Images } from '@/utils/liquide'
import { dessinerService, dureeService, gesteService, imagesDe } from '@/utils/service'
import { Note } from './Note'

type Verre = { boisson: Boisson; images: Images }
const DEPART = 0.55

/** La boisson choisie arrive et se remplit sous les yeux du client ; la précédente s'en va. */
export function ServiceVue({ boisson }: { boisson: Boisson }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const [{ verre, avant }, setScene] = useState<{ verre?: Verre; avant?: Verre }>({})
  const [geste, setGeste] = useState<string>()

  useEffect(() => {
    let perime = false
    chargerImages(imagesDe(boisson)).then(images => { if (!perime) setScene(s => ({ verre: { boisson, images }, avant: s.verre })) })
      .catch(erreur => console.error('Boisson non dessinée :', erreur))
    return () => { perime = true }
  }, [boisson])

  useAnimation(toile, useCallback((ctx: CanvasRenderingContext2D, temps: number) => {
    if (!verre) return false
    const fin = dureeService(verre.boisson), calme = mouvementReduit(), t = calme ? fin : temps
    ctx.resetTransform(); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    if (avant && t < DEPART) dessinerService(ctx, avant.images, avant.boisson, dureeService(avant.boisson), { decale: passage(0, DEPART, t) })
    dessinerService(ctx, verre.images, verre.boisson, t)
    setGeste(calme ? undefined : gesteService(verre.boisson, t))
    return !calme && (t < fin || !!verre.boisson.bulles || !!verre.boisson.vapeur)
  }, [verre, avant]))

  return <div className="@container relative"><canvas ref={toile} aria-hidden className="aspect-square w-full" /><Note texte={geste} /></div>
}
