import { useEffect, useRef } from 'react'
import type { Recette } from '@/constants/crepes'
import { CADENCE, chargerFilm, dessinerCrepe, DUREE_POSE, FIN, FORMAT, imagesA } from '@/utils/crepe'

type Props = { recette: Recette; emballer: boolean; onFin: () => void }
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** La crêpe : chaque ajout se pose dessus ; avec `emballer`, elle s'enroule telle qu'elle est garnie puis sa boîte se ferme. */
export function CrepeVue({ recette, emballer, onFin }: Props) {
  const toile = useRef<HTMLCanvasElement>(null)
  const arrivees = useRef<Record<string, number> | null>(null)
  const fini = useRef(onFin)
  useEffect(() => { fini.current = onFin }, [onFin])

  useEffect(() => {
    const canvas = toile.current!, ctx = canvas.getContext('2d')!
    let image = 0, perime = false
    canvas.width = Math.min(FORMAT.largeur * 1.5, Math.round(canvas.clientWidth * devicePixelRatio))
    canvas.height = Math.round(canvas.width * FORMAT.hauteur / FORMAT.largeur)

    const composer = async () => {
      const images = await imagesA(recette, 0)
      if (perime) return
      const maintenant = performance.now(), debut = arrivees.current && !calme() ? maintenant : -Infinity
      arrivees.current = Object.fromEntries(images.map(({ nom }) => [nom, arrivees.current?.[nom] ?? debut]))
      const boucle = (t: number) => {
        const ages = Object.fromEntries(Object.entries(arrivees.current!).map(([nom, a]) => [nom, Math.max(0, t - a)]))
        dessinerCrepe(ctx, images, ages)
        if (Object.values(ages).some(age => age < DUREE_POSE)) image = requestAnimationFrame(boucle)
      }
      boucle(maintenant)
      // le client compose : son film se prépare avant qu'il commande
      if (debut !== -Infinity) await chargerFilm(recette)
    }
    const rouler = async () => {
      if (calme()) dessinerCrepe(ctx, await imagesA(recette, FIN))
      else {
        dessinerCrepe(ctx, await imagesA(recette, 0)) // la crêpe reste affichée pendant le chargement
        const film = await chargerFilm(recette)
        if (perime) return
        await new Promise<void>(termine => {
          const depart = performance.now()
          const boucle = (t: number) => {
            const k = Math.max(0, Math.min(FIN, Math.floor((t - depart) / CADENCE)))
            dessinerCrepe(ctx, film[k])
            if (k < FIN) image = requestAnimationFrame(boucle)
            else termine()
          }
          image = requestAnimationFrame(boucle)
        })
      }
      if (!perime) fini.current()
    }

    const travail = emballer ? rouler() : composer()
    travail.catch(erreur => { console.error('Crêpe non dessinée :', erreur); if (emballer && !perime) fini.current() })
    return () => { perime = true; cancelAnimationFrame(image) }
  }, [recette, emballer])

  return <canvas ref={toile} aria-hidden className="w-full" style={{ aspectRatio: `${FORMAT.largeur} / ${FORMAT.hauteur}` }} />
}
