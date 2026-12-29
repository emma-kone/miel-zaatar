import { ArrowDown, ArrowRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { NOM } from '@/constants/infos'
import { ETAPES, FOUR } from '@/constants/preparation'
import { useProgression } from '@/hooks/useProgression'
import { adresse, chargerFilm, IMAGES } from '@/utils/film'

type Recette = keyof typeof ETAPES
const RECETTES: Recette[] = ['gateau', 'pizza']
const MOBILE = '(max-width: 767px)'
const MOUVEMENT_REDUIT = '(prefers-reduced-motion: reduce)'
/** Part du défilement où la recette commence et finit. La pause finale laisse la section suivante s'afficher sans faire saccader le film. */
const [DEBUT, FIN] = [0.01, 0.88]
/** Opacité invisible à l'œil : la carte graphique prépare le halo du four dès le chargement, pas en plein défilement. */
const AMORCE = 0.004

const borner = (x: number) => Math.min(1, Math.max(0, x))
const etapeA = (recette: Recette, q: number) => ETAPES[recette].findLastIndex(([debut]) => q >= debut)

/** Le grand moment : défiler prépare le gâteau et la pizza en même temps, jusqu'à la première part. */
export function Ouverture() {
  const section = useRef<HTMLElement>(null)
  const toiles = useRef<Partial<Record<Recette, HTMLCanvasElement | null>>>({})
  const fours = useRef<Partial<Record<Recette, HTMLDivElement | null>>>({})
  const films = useRef<Partial<Record<Recette, ReturnType<typeof chargerFilm>>>>({})
  const avancement = useRef(0)
  const [etapes, setEtapes] = useState({ gateau: -1, pizza: -1 })
  const [pret, setPret] = useState(false)

  const dessiner = () => {
    const p = avancement.current, q = borner((p - DEBUT) / (FIN - DEBUT))
    let dessine = true
    for (const recette of RECETTES) {
      const [a, b, c, d] = FOUR[recette]
      const chaleur = borner((q - a) / (b - a)) * borner((d - q) / (d - c))
      const brume = Math.max(chaleur, recette === 'pizza' ? borner((q - 0.6) / 0.08) * 0.8 : borner((q - 0.24) / 0.05) * borner((0.42 - q) / 0.06))
      dessine = !!films.current[recette]?.dessiner(q, brume) && dessine
      fours.current[recette]!.style.opacity = String(Math.max(AMORCE, chaleur))
    }
    if (dessine) setPret(true)
    const [gateau, pizza] = RECETTES.map(r => (q > 0 ? etapeA(r, q) : -1))
    setEtapes(e => (e.gateau === gateau && e.pizza === pizza ? e : { gateau, pizza }))
  }

  useProgression(section, p => {
    if (matchMedia(MOUVEMENT_REDUIT).matches) return
    avancement.current = p
    if (p > 0) RECETTES.forEach(r => films.current[r]?.affiner())
    dessiner()
  })

  useEffect(() => {
    if (matchMedia(MOUVEMENT_REDUIT).matches) return
    const mobile = matchMedia(MOBILE).matches
    let attente = 0
    for (const recette of RECETTES) films.current[recette] = chargerFilm(recette, toiles.current[recette]!, mobile, () => { attente ||= requestAnimationFrame(() => { attente = 0; dessiner() }) })
    const charges = films.current
    return () => { cancelAnimationFrame(attente); RECETTES.forEach(r => charges[r]?.arreter()) }
  }, [])

  const moitie = (recette: Recette, titre: string, texte: string, vers: string, lien: string) => {
    const sucre = recette === 'gateau', etape = etapes[recette], auFour = etape === (sucre ? 1 : 4)
    const encre = sucre && !auFour ? 'text-cerise' : 'text-creme'
    return (
      <div className={`relative overflow-hidden ${sucre ? 'bg-dragee' : 'bg-persil'}`}>
        <div ref={e => { fours.current[recette] = e }} aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_50%_62%,#a43c0c,#3a1207_48%,#170805)] opacity-0" />
        <span className={`absolute inset-x-0 top-20 text-center font-titre text-[18vw] leading-none transition-[opacity,color] duration-300 md:top-[12vh] md:text-[13vw] ${encre} ${sucre ? '' : 'max-md:top-3'} ${etape >= 0 ? 'max-md:opacity-0' : ''}`}>{titre}</span>
        <div className={`pointer-events-none absolute bottom-0 left-1/2 aspect-square w-[max(90%,45svh)] -translate-x-1/2 md:w-[max(100%,100svh)] ${sucre ? 'max-md:translate-y-[7%]' : 'max-md:-translate-y-[15%]'}`}>
          <picture className={pret ? 'invisible' : ''}>
            <source media={`${MOBILE} and (prefers-reduced-motion: reduce)`} srcSet={adresse(recette, IMAGES, true)} />
            <source media={MOUVEMENT_REDUIT} srcSet={adresse(recette, IMAGES, false)} />
            <source media={MOBILE} srcSet={adresse(recette, 0, true)} />
            <img src={adresse(recette, 0, false)} alt={sucre ? 'La préparation d’un gâteau à la crème et au chocolat, décoré de macarons' : 'La préparation d’une pizza au fromage gratiné, poivrons et olives'} fetchPriority="high" className="absolute size-full" />
          </picture>
          <canvas ref={e => { toiles.current[recette] = e }} aria-hidden className="absolute size-full" />
        </div>
        <div className={`absolute inset-x-0 top-20 px-5 md:top-auto md:bottom-8 md:flex md:items-end md:justify-between md:gap-6 md:px-8 md:max-lg:flex-col md:max-lg:gap-4 ${sucre ? 'max-md:bottom-3 max-md:top-auto md:max-lg:items-start' : 'max-md:top-5 lg:flex-row-reverse'}`}>
          <p>
            {etape < 0
              ? <span className={`hidden w-60 text-lg font-medium leading-snug xl:block ${sucre ? 'text-encre' : 'text-right text-creme'}`}>{texte}</span>
              : <span key={etape} className="inline-block animate-[etape_.45s_ease-out] rounded-full bg-creme px-5 py-2.5 font-titre text-xl leading-tight text-encre md:text-2xl">{ETAPES[recette][etape][1]}</span>}
          </p>
          <Link to={vers} className={`${sucre ? 'bouton-plein' : 'bouton-clair'} shrink-0 whitespace-nowrap max-md:hidden`}>{lien} <ArrowRight aria-hidden className="size-5" /></Link>
        </div>
      </div>
    )
  }

  return (
    <section ref={section} aria-label="Bienvenue" className="relative h-[660svh] motion-reduce:h-svh">
      <div className="sticky top-0 h-svh min-h-[34rem] overflow-hidden">
        <h1 className="sr-only">{NOM}</h1>
        <div className="grid h-full grid-rows-[1fr_1.12fr] md:grid-cols-2 md:grid-rows-1">
          {moitie('gateau', 'Miel', "Gâteaux d'anniversaire, crêpes, gaufres et pâtisseries.", '/carte?univers=sucre', 'Côté sucré')}
          {moitie('pizza', 'Zaatar', 'Grillades libanaises, chawarmas, burgers et pizzas.', '/carte?univers=sale', 'Côté salé')}
        </div>
        <p className={`pointer-events-none absolute left-1/2 top-[46%] flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-creme px-5 py-2.5 font-semibold text-encre transition-opacity duration-500 motion-reduce:hidden md:top-auto md:bottom-28 md:translate-y-0 ${etapes.gateau < 0 ? '' : 'opacity-0'}`}>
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
