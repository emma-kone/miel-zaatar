import { useEffect, useRef } from 'react'
import type { Garniture, Recette } from '@/constants/pizzas'
import { dessinerPizza, DUREE_CHUTE, ENTIERES, images, reconnaitre } from '@/utils/pizza'

type Props = { recette: Recette; anime?: boolean; className?: string }

/** Une pizza vue de dessus : l'image entière pour une recette de la carte, sinon composée ingrédient par ingrédient. Avec `anime`, chaque ajout tombe dessus. */
export function PizzaVue(props: Props) {
  const entiere = !props.anime && ENTIERES[reconnaitre(props.recette)?.photo ?? '']
  return entiere
    ? <img src={entiere} alt="" width={640} height={640} loading="lazy" decoding="async" draggable={false} className={`aspect-square w-full ${props.className ?? ''}`} />
    : <PizzaComposee {...props} />
}

function PizzaComposee({ recette, anime = false, className = '' }: Props) {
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
