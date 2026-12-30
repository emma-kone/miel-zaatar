import { useEffect, useRef } from 'react'
import type { Boite } from '@/constants/emballages'
import { chargerBoite, dessinerEmballage, dureeDe, type Produit } from '@/utils/emballage'

type Props = { boite: Boite; produit: () => Promise<Produit>; onFin: () => void }

/** Le produit tel que le client l'a composé part dans sa boîte. */
export function Emballage({ boite, produit, onFin }: Props) {
  const toile = useRef<HTMLCanvasElement>(null)
  const props = useRef({ produit, onFin })
  useEffect(() => { props.current = { produit, onFin } }, [produit, onFin])

  useEffect(() => {
    const canvas = toile.current!, ctx = canvas.getContext('2d')!
    const duree = dureeDe(boite)
    let image = 0, perime = false
    canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio))
    const jouer = async () => {
      const chargement = chargerBoite(boite)
      chargement.catch(() => {}) // l'échec est traité à l'attente, plus bas
      const contenu = await props.current.produit()
      if (perime) return
      // le produit reste à l'écran pendant que sa boîte se charge
      dessinerEmballage(ctx, boite, null, contenu, 0)
      const images = await chargement
      if (perime) return
      const debut = matchMedia('(prefers-reduced-motion: reduce)').matches ? -duree : 0, depart = performance.now()
      const boucle = (maintenant: number) => {
        const t = Math.max(0, maintenant - depart - debut)
        dessinerEmballage(ctx, boite, images, contenu, Math.min(t, duree))
        if (t < duree) image = requestAnimationFrame(boucle)
        else props.current.onFin()
      }
      boucle(depart)
    }
    jouer().catch(erreur => { console.error('Emballage non dessiné :', erreur); if (!perime) props.current.onFin() })
    return () => { perime = true; cancelAnimationFrame(image) }
  }, [boite])

  return <canvas ref={toile} aria-hidden className="aspect-square w-full [mask-image:linear-gradient(90deg,transparent,#000_7%_93%,transparent)]" />
}
