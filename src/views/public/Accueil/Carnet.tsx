import { lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router'
import ferme from '@/assets/livre/ferme.webp'
import ouvert from '@/assets/livre/ouvert.webp'
import grill from '@/assets/photos/grill.webp'
import pull from '@/assets/photos/pull.webp'
import { MenuBook } from '@/components/ui/menu-book-with-click-open-effect'

const Lecteur = lazy(() => import('@/components/carnet/Lecteur').then(m => ({ default: m.Lecteur })))

const PAGES = [
  ['entrees', 'Entrées'], ['chawarmas', 'Chawarmas'], ['burgers', 'Burgers'], ['pizzas', 'Pizzas'],
  ['viandes', 'Grillades'], ['crepes', 'Crêpes'], ['gaufres', 'Gaufres'], ['jus', 'Jus'],
]

/** Le carnet de 21st.dev : le toucher, ou toucher une rubrique, l'amène au centre de l'écran pour le feuilleter. */
export function Carnet() {
  const cadre = useRef<HTMLDivElement>(null)
  const [lecture, setLecture] = useState<{ origine: DOMRect; rubrique?: string } | null>(null)
  const lire = (rubrique?: string) => setLecture({ origine: cadre.current!.getBoundingClientRect(), rubrique })
  return (
    <section className="cote-sale feston overflow-clip bg-background text-foreground [--bord:var(--color-creme)]">
      <div className="mx-auto grid max-w-7xl items-center gap-x-16 px-5 py-20 md:grid-cols-[1fr_1.1fr] md:px-10 md:pb-16 md:pt-28">
        <div>
          <h2 className="text-5xl leading-none md:text-7xl">Ouvrez la carte</h2>
          <p className="mt-5 max-w-md text-lg">Du manakish au petit-déjeuner jusqu'au chawarma de minuit : prenez le carnet et feuilletez-le, tous les prix sont dedans.</p>
          <button type="button" onClick={() => lire()} className="bouton-clair relative z-10 mt-7">Feuilleter le carnet</button>
        </div>
        <div ref={cadre} onClick={e => { if ((e.target as Element).closest('.mb-toggle')) lire() }} className="-mx-[20vw] -mt-10 mb-20 flex justify-center md:-mx-10 md:-mt-24 md:mb-0">
          <MenuBook
            size="min(42rem, 132vw)" openOnHover
            artwork={{ closed: ferme, open: ouvert }}
            items={PAGES.map(([id, label]) => ({ id, label, onSelect: () => lire(id) }))}
            navigationLabel="Ouvrir le carnet à une rubrique" openLabel="Ouvrir le carnet" closeLabel="Fermer le carnet"
          />
        </div>
      </div>
      {lecture && <Suspense><Lecteur {...lecture} onFermer={() => setLecture(null)} /></Suspense>}
      <div className="grid md:grid-cols-[1.35fr_1fr]">
        <Photo vers="/carte/pizzas" src={pull} alt="Une part de pizza soulevée, le fromage qui file" titre="Le fromage qui file" />
        <Photo vers="/carte/viandes" src={grill} alt="Des brochettes de viande au-dessus des flammes" titre="La viande sur le feu" />
      </div>
    </section>
  )
}

const Photo = ({ vers, src, alt, titre }: Record<'vers' | 'src' | 'alt' | 'titre', string>) => (
  <Link to={vers} className="group relative block h-[70svh] overflow-hidden focus-visible:-outline-offset-8 md:h-[82svh]">
    <img src={src} alt={alt} loading="lazy" className="derive size-full object-cover transition-transform duration-1000 ease-out group-hover:scale-105 motion-reduce:transition-none" />
    <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/75 to-transparent px-5 pb-8 pt-28 text-balance font-titre text-4xl text-creme md:px-10 md:text-6xl">{titre}</span>
  </Link>
)
