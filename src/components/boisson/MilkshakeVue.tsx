import { useCallback, useEffect, useRef, useState } from 'react'
import type { Milkshake } from '@/constants/milkshakes'
import { mouvementReduit, useAnimation } from '@/hooks/useAnimation'
import type { Images } from '@/utils/liquide'
import { anatomie, chargerBlender, chargerGarnitures, dessinerBlender, dessinerPreparation, dureeMilkshake, gesteMilkshake, hauteurChute, morceaux } from '@/utils/milkshake'
import { Note } from './Note'

type Props = { milkshake: Milkshake; preparer: boolean; servi: boolean; onFin: () => void }

/** Le blender qu'on remplit ; avec `preparer`, tout est mixé, versé et garni. `servi` montre directement le verre fini. */
export function MilkshakeVue({ milkshake, preparer, servi, onFin }: Props) {
  const toile = useRef<HTMLCanvasElement>(null)
  const poses = useRef<Record<string, number>>({}) // depuis quand chaque ingrédient tombe (s)
  const fini = useRef(onFin)
  const [images, setImages] = useState<Images>()
  const [geste, setGeste] = useState<string>()
  useEffect(() => { fini.current = onFin }, [onFin])

  useEffect(() => {
    let perime = false
    chargerBlender()
      .then(async blender => { if (!perime) setImages(blender); return { ...blender, ...await chargerGarnitures() } })
      .then(tout => { if (!perime) setImages(tout) })
      .catch(erreur => console.error('Milkshake non dessiné :', erreur))
    return () => { perime = true }
  }, [])

  useAnimation(toile, useCallback((ctx: CanvasRenderingContext2D, temps: number) => {
    if (!images) return false
    const calme = mouvementReduit()
    if (preparer || servi) {
      poses.current = {}
      if (preparer && !images.cerise) return true // les garnitures finissent de se charger
      const fin = dureeMilkshake(milkshake), t = servi || calme ? fin : Math.min(fin, temps)
      dessinerPreparation(ctx, images, milkshake, t)
      setGeste(t < fin ? gesteMilkshake(milkshake, t) : undefined)
      if (!servi && t >= fin) fini.current()
      return t < fin
    }
    setGeste(undefined)
    const maintenant = performance.now() / 1000
    poses.current = Object.fromEntries(morceaux(milkshake).map(({ cle }) => [cle, poses.current[cle] ?? maintenant]))
    const chutes = Object.fromEntries(Object.entries(poses.current).map(([cle, debut]) => [cle, calme ? 0 : hauteurChute(maintenant - debut)]))
    dessinerBlender(ctx, images, milkshake, chutes)
    return Object.values(poses.current).some(debut => maintenant - debut < 2)
  }, [images, milkshake, preparer, servi]))

  return <div className="@container relative"><canvas ref={toile} aria-hidden className="aspect-square w-full" /><Note texte={geste} />{servi && <Anatomie milkshake={milkshake} />}</div>
}

/** Le verre servi, couche par couche. La composition est déjà écrite au-dessus : ces repères sont muets pour les lecteurs d'écran. */
const Anatomie = ({ milkshake }: { milkshake: Milkshake }) => (
  <ul aria-hidden className="pointer-events-none">
    {anatomie(milkshake).map(({ nom, haut }, i) => (
      <li key={nom} style={{ top: `${haut}%`, animationDelay: `${i * 90}ms` }} className="repere absolute left-0 flex w-[36%] -translate-y-1/2 items-center justify-end gap-2 pl-3 text-right text-[clamp(.8rem,3.4cqw,1rem)] font-semibold leading-tight">{nom}<span className="h-px w-[14%] shrink-0 bg-current" /></li>
    ))}
  </ul>
)
