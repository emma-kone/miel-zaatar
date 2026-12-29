import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import { LignePlat } from '@/components/carte/LignePlat'
import { Atelier } from '@/components/pizza/Atelier'
import { APPARENCES } from '@/constants/apparences'
import { CARTE } from '@/constants/carte'
import { aPartirDe } from '@/utils/format'
import { Introuvable } from '@/views/public/Introuvable'

/** La page d'une rubrique, à ses couleurs, avec tous ses plats et les rubriques voisines. */
export function Rubrique() {
  const { rubrique } = useParams()
  const onglets = useRef<HTMLElement>(null)
  const rang = CARTE.findIndex(r => r.id === rubrique)

  useEffect(() => {
    const barre = onglets.current, actif = barre?.querySelector<HTMLElement>('[aria-current]')
    if (barre && actif) barre.scrollLeft = actif.offsetLeft - (barre.clientWidth - actif.clientWidth) / 2
  }, [rubrique])

  if (rang < 0) return <Introuvable />
  const { id, titre, plats } = CARTE[rang], { fond, encre, image } = APPARENCES[id]
  const voisines = [CARTE.at(rang - 1)!, CARTE[(rang + 1) % CARTE.length]]

  return (
    <div id="contenu">
      <header style={{ background: fond, color: encre }} className="relative overflow-hidden print:bg-transparent!">
        <div className="mx-auto flex min-h-[21rem] max-w-7xl flex-col justify-end px-5 pb-8 pt-28 md:min-h-[30rem] md:px-10 md:pb-12 print:min-h-0 print:p-0">
          <Link to="/carte" className="relative z-10 mb-auto inline-flex min-h-11 items-center gap-2 self-start font-semibold underline-offset-4 hover:underline print:hidden"><ArrowLeft aria-hidden className="size-5" />Toute la carte</Link>
          <h1 className="relative z-10 max-w-[7ch] text-[min(2.6rem,10.5vw)] leading-[.95] md:max-w-[8ch] md:text-8xl">{titre}</h1>
          <p className="relative z-10 mt-4 text-lg font-medium md:text-xl">{plats.length} choix, {aPartirDe(plats)}</p>
        </div>
        <img src={image} alt="" fetchPriority="high" className="absolute -right-24 top-24 size-56 rounded-full object-cover md:right-[max(2rem,calc(50vw-38rem))] md:top-28 md:size-[29rem] print:hidden" />
      </header>

      <nav ref={onglets} aria-label="Rubriques" className="sticky top-[4.25rem] z-10 overflow-x-auto border-b border-border bg-creme md:top-20 print:hidden">
        <div className="mx-auto flex w-max gap-1 px-5 py-2 md:px-10">
          {CARTE.map(r => <NavLink key={r.id} to={`/carte/${r.id}`} className="flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 hover:bg-muted aria-[current]:bg-encre aria-[current]:font-semibold aria-[current]:text-creme">{r.titre}</NavLink>)}
        </div>
      </nav>

      <div className="mx-auto max-w-7xl px-5 pb-16 pt-8 md:px-10 md:pt-12">
        {id === 'pizzas' && <Atelier />}
        <ul className={`gap-x-12 ${id === 'pizzas' ? 'hidden print:grid' : 'grid'} lg:grid-cols-2 print:grid-cols-2`}>{plats.map(p => <LignePlat key={p.nom} {...p} />)}</ul>
      </div>

      <nav aria-label="Rubriques voisines" className="grid grid-cols-2 print:hidden">
        {voisines.map((v, i) => (
          <Link key={v.id} to={`/carte/${v.id}`} style={{ background: APPARENCES[v.id].fond, color: APPARENCES[v.id].encre }} className={`group flex min-h-36 flex-col justify-center gap-2 px-5 py-8 focus-visible:-outline-offset-8 md:min-h-52 md:px-10 ${i ? 'items-end text-right' : ''}`}>
            {i ? <ArrowRight aria-hidden className="size-6 transition-transform group-hover:translate-x-2" /> : <ArrowLeft aria-hidden className="size-6 transition-transform group-hover:-translate-x-2" />}
            <span className="sr-only">{i ? 'Rubrique suivante : ' : 'Rubrique précédente : '}</span>
            <span className="font-titre text-2xl leading-tight md:text-5xl">{v.titre}</span>
          </Link>
        ))}
      </nav>
    </div>
  )
}
