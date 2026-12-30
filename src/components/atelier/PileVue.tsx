import { useEffect, useRef } from 'react'
import type { Atelier, Recette } from '@/constants/ateliers'
import { chargerPile, dessinerPile } from '@/utils/atelier'
import { chargerBoite } from '@/utils/emballage'

const CHUTE = 0.75, SOULEVE = 0.5

/** Le produit en cours de composition : on soulève le dessus, l'ingrédient tombe, tout se repose. `ferme` pose le couvercle. */
export function PileVue({ atelier, recette, ferme = false, onFerme }: { atelier: Atelier; recette: Recette; ferme?: boolean; onFerme?: () => void }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const leves = useRef<Record<string, number> | null>(null)
  const fini = useRef(onFerme)
  useEffect(() => { fini.current = onFerme }, [onFerme])

  useEffect(() => {
    const canvas = toile.current!, ctx = canvas.getContext('2d')!
    let image = 0, perime = false
    const poser = async () => {
      const pile = await chargerPile(atelier, recette, ferme)
      if (perime) return
      canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio)) // après le chargement : la vue précédente reste affichée d'ici là
      const avant = leves.current, calme = !avant || matchMedia('(prefers-reduced-motion: reduce)').matches
      const premier = calme ? -1 : pile.findIndex(({ cle }) => cle !== 'frites' && !(cle in avant))
      const enLair: Record<string, number> = leves.current = Object.fromEntries(pile.map(({ cle }, i) => {
        const nouveau = !calme && !(cle in avant), dessus = premier >= 0 && i > premier && atelier.famille === 'burger'
        return [cle, nouveau ? CHUTE + (dessus ? SOULEVE : 0) + (cle === 'bandeau' ? 0.9 : 0) : calme ? 0 : avant[cle] + (dessus ? CHUTE + SOULEVE : 0)]
      }))
      let hier = performance.now()
      const boucle = (t: number) => {
        const reste = Math.exp(-Math.max(0, t - hier) / 95)
        hier = t
        for (const cle in enLair) enLair[cle] = enLair[cle] * reste < 0.002 ? 0 : enLair[cle] * reste
        dessinerPile(ctx, atelier, pile, { ...atelier.vue, leves: enLair })
        if (Object.values(enLair).some(Boolean)) image = requestAnimationFrame(boucle)
        else if (ferme) fini.current?.()
      }
      boucle(hier)
      // le client compose : sa boîte se prépare avant qu'il commande
      if (avant && atelier.boite) await chargerBoite(atelier.boite(recette))
    }
    poser().catch(erreur => { console.error('Produit non dessiné :', erreur); if (ferme && !perime) fini.current?.() })
    return () => { perime = true; cancelAnimationFrame(image) }
  }, [atelier, recette, ferme])

  return <canvas ref={toile} aria-hidden className="aspect-square w-full" />
}
