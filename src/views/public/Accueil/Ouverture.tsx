import { ArrowDown, ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { NOM } from '@/constants/infos'
import { FOUR } from '@/constants/preparation'
import { useDefilement } from '@/hooks/useDefilement'
import { adresse, IMAGES } from '@/utils/film'
import { chargerVideo, type Video } from '@/utils/video'

type Recette = keyof typeof FOUR
const RECETTES: Recette[] = ['gateau', 'pizza']
const MOBILE = '(max-width: 767px)'
const MOUVEMENT_REDUIT = '(prefers-reduced-motion: reduce)'
/** Opacité invisible à l'œil : la carte graphique prépare le halo du four dès le chargement, pas en plein défilement. */
const AMORCE = 0.004

const borner = (x: number) => Math.min(1, Math.max(0, x))

/** Le grand moment : défiler prépare le gâteau et la pizza en même temps, jusqu'à la première part. */
export function Ouverture() {
  const section = useRef<HTMLElement>(null)
  const toiles = useRef<Partial<Record<Recette, HTMLCanvasElement | null>>>({})
  const fours = useRef<Partial<Record<Recette, HTMLDivElement | null>>>({})
  const films = useRef<Partial<Record<Recette, Video>>>({})
  const [commence, setCommence] = useState(false)
  const [gateauAuFour, setGateauAuFour] = useState(false)
  const [pret, setPret] = useState(false)
  /* Vidéo refusée par l'appareil : la photo du résultat la remplace. */
  const [fige, setFige] = useState(false)

  useDefilement(section, (s, visible) => RECETTES.forEach(r => films.current[r]?.suivre(s, visible)))

  useEffect(() => {
    if (matchMedia(MOUVEMENT_REDUIT).matches) return
    const charges = films.current, dessinees = new Set<Recette>()
    for (const recette of RECETTES) charges[recette] = chargerVideo(recette, toiles.current[recette]!, q => {
      const [a, b, c, d] = FOUR[recette]
      const chaleur = borner((q - a) / (b - a)) * borner((d - q) / (d - c))
      fours.current[recette]!.style.opacity = String(Math.max(AMORCE, chaleur))
      if (dessinees.add(recette).size === RECETTES.length) setPret(true)
      if (recette === 'gateau') { setGateauAuFour(chaleur > 0.4); setCommence(q > 0) }
      return Math.max(chaleur, recette === 'pizza' ? borner((q - 0.6) / 0.08) * 0.8 : borner((q - 0.24) / 0.05) * borner((0.42 - q) / 0.06))
    }, () => setFige(true))
    return () => RECETTES.forEach(r => charges[r]?.arreter())
  }, [])

  const moitie = (recette: Recette, titre: string, texte: string, vers: string, lien: string) => {
    const sucre = recette === 'gateau'
    const encre = sucre && !gateauAuFour ? 'text-cerise' : 'text-creme'
    return (
      <div className={`relative overflow-hidden ${sucre ? 'bg-dragee' : 'bg-persil'}`}>
        <div ref={e => { fours.current[recette] = e }} aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_62%,#a43c0c,#3a1207_48%,#170805)] opacity-0" />
        <span className={`absolute inset-x-0 top-20 text-center font-titre text-[18vw] leading-none transition-colors duration-300 md:top-[12vh] md:text-[13vw] ${encre} ${sucre ? '' : 'max-md:top-3'}`}>{titre}</span>
        <div className={`pointer-events-none absolute bottom-0 left-1/2 aspect-square w-[max(90%,45svh)] -translate-x-1/2 md:w-[max(100%,100svh)] ${sucre ? 'max-md:translate-y-[7%]' : 'max-md:-translate-y-[15%]'}`}>
          <picture className={pret && !fige ? 'invisible' : ''}>
            <source media={`${MOBILE} and (prefers-reduced-motion: reduce)`} srcSet={adresse(recette, IMAGES, true)} />
            <source media={MOUVEMENT_REDUIT} srcSet={adresse(recette, IMAGES, false)} />
            <source media={MOBILE} srcSet={adresse(recette, fige ? IMAGES : 0, true)} />
            <img src={adresse(recette, fige ? IMAGES : 0, false)} alt={sucre ? 'La préparation d’un gâteau à la crème et au chocolat, décoré de macarons' : 'La préparation d’une pizza au fromage gratiné, poivrons et olives'} fetchPriority="high" className="absolute size-full" />
          </picture>
          <canvas ref={e => { toiles.current[recette] = e }} aria-hidden className={`absolute size-full ${fige ? 'invisible' : ''}`} />
        </div>
        <div className={`absolute inset-x-0 bottom-8 hidden items-end justify-end gap-6 px-8 md:flex xl:justify-between ${sucre ? '' : 'flex-row-reverse'}`}>
          <p className={`hidden w-60 text-lg font-medium leading-snug transition-opacity duration-300 xl:block ${sucre ? 'text-encre' : 'text-right text-creme'} ${commence ? 'opacity-0' : ''}`}>{texte}</p>
          <Link to={vers} className={`${sucre ? 'bouton-plein' : 'bouton-clair'} shrink-0 whitespace-nowrap`}>{lien} <ArrowRight aria-hidden className="size-5" /></Link>
        </div>
      </div>
    )
  }

  return (
    <section ref={section} aria-label="Bienvenue" className="relative h-[280svh] motion-reduce:h-svh">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        <h1 className="sr-only">{NOM}</h1>
        <div className="grid h-full grid-rows-[1fr_1.12fr] md:grid-cols-2 md:grid-rows-1">
          {moitie('gateau', 'Miel', "Gâteaux d'anniversaire, crêpes, gaufres et pâtisseries.", '/carte?univers=sucre', 'Côté sucré')}
          {moitie('pizza', 'Zaatar', 'Grillades libanaises, chawarmas, burgers et pizzas.', '/carte?univers=sale', 'Côté salé')}
        </div>
        <p className={`pointer-events-none absolute left-1/2 top-[46%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-creme px-5 py-2.5 font-semibold text-encre transition-opacity duration-500 motion-reduce:hidden md:top-auto md:bottom-28 md:translate-y-0 ${commence ? 'opacity-0' : ''}`}>
          Défilez, on cuisine <ArrowDown aria-hidden className="size-5" />
        </p>
        <div className="absolute inset-x-0 bottom-0 grid grid-cols-2 gap-3 p-4 pb-20 md:hidden">
          <Link to="/carte?univers=sucre" className="bouton-plein">Côté sucré</Link>
          <Link to="/carte?univers=sale" className="bouton-clair">Côté salé</Link>
        </div>
      </div>
    </section>
  )
}
