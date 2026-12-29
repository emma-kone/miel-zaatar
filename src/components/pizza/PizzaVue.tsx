import { useEffect, useRef } from 'react'
import type { Garniture, Recette } from '@/constants/pizzas'
import { dessinerPizza, DUREE_CHUTE, images } from '@/utils/pizza'

/** Une pizza vue de dessus, composée avec les vrais ingrédients de sa recette. Avec `anime`, chaque ajout tombe dessus. */
export function PizzaVue({ recette, anime = false, className = '' }: { recette: Recette; anime?: boolean; className?: string }) {
  const toile = useRef<HTMLCanvasElement>(null)
  const arrivees = useRef<Partial<Record<Garniture, number>> | null>(null)

  useEffect(() => {
    const canvas = toile.current!
    let image = 0, perime = false
    const cadre = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting) return
      cadre.disconnect()
      const photos = await images(recette).catch(erreur => console.error('Pizza non dessinée :', erreur))
      if (perime || !photos) return
      const maintenant = performance.now(), premier = !arrivees.current
      const immobile = !anime || premier || matchMedia('(prefers-reduced-motion: reduce)').matches
      arrivees.current = Object.fromEntries(recette.garnitures.map(g => [g, arrivees.current?.[g] ?? (immobile ? -Infinity : maintenant)]))
      canvas.width = canvas.height = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio))
      const ctx = canvas.getContext('2d')!
      const boucle = (t: number) => {
        const ages = Object.fromEntries(Object.entries(arrivees.current!).map(([g, debut]) => [g, t - debut]))
        dessinerPizza(ctx, recette, photos, ages)
        if (Object.values(ages).some(age => age < DUREE_CHUTE)) image = requestAnimationFrame(boucle)
      }
      boucle(maintenant)
    }, { rootMargin: '300px' })
    cadre.observe(canvas)
    return () => { perime = true; cadre.disconnect(); cancelAnimationFrame(image) }
  }, [recette, anime])

  return <canvas ref={toile} aria-hidden className={`aspect-square w-full ${className}`} />
}
