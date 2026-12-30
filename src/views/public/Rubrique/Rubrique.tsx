import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { AtelierPile } from '@/components/atelier/AtelierPile'
import { ChoixPlat } from '@/components/atelier/ChoixPlat'
import { AtelierBoisson } from '@/components/boisson/AtelierBoisson'
import { AtelierMilkshake } from '@/components/boisson/AtelierMilkshake'
import { LignePlat } from '@/components/carte/LignePlat'
import { AtelierCrepe } from '@/components/crepe/AtelierCrepe'
import { BarreRubriques } from '@/components/navigation/BarreRubriques'
import { Atelier } from '@/components/pizza/Atelier'
import { APPARENCES } from '@/constants/apparences'
import { ATELIERS } from '@/constants/ateliers'
import { SERVICES } from '@/constants/boissons'
import { CARTE } from '@/constants/carte'
import { MILKSHAKES } from '@/constants/milkshakes'
import { ancre } from '@/utils/format'
import { aUnAtelier, lienAtelier } from '@/utils/personnaliser'
import { Introuvable } from '@/views/public/Introuvable'
import { EnTeteRubrique } from './EnTeteRubrique'

/** La page d'une rubrique, à ses couleurs. `?plat=` dit de quel plat part l'atelier. */
export function Rubrique() {
  const { rubrique } = useParams()
  const { key } = useLocation()
  const plat = useSearchParams()[0].get('plat')
  const rang = CARTE.findIndex(r => r.id === rubrique)
  if (rang < 0) return <Introuvable />

  const { id, plats } = CARTE[rang]
  const voisines = [CARTE.at(rang - 1)!, CARTE[(rang + 1) % CARTE.length]]
  const selection = plat && lienAtelier(id, plat) ? { nom: plat, cle: key } : undefined
  const milkshake = id === 'glaces' && !!selection && selection.nom in MILKSHAKES, pizzas = id === 'pizzas'

  return (
    <div id="contenu">
      <EnTeteRubrique {...CARTE[rang]} />
      <BarreRubriques rubrique={id} />

      <div className="mx-auto max-w-7xl px-5 pb-16 pt-8 md:px-10 md:pt-10">
        {aUnAtelier(id) && (
          <div id="personnaliser" className="scroll-mt-14 md:scroll-mt-16">
            {!pizzas && !SERVICES[id] && <ChoixPlat rubrique={id} plats={plats} choisi={selection?.nom} />}
            {pizzas && <div id="choix" className="scroll-mt-14 md:scroll-mt-16"><Atelier selection={selection} /></div>}
            {id === 'crepes' && <AtelierCrepe selection={selection} />}
            {ATELIERS[id] && <AtelierPile key={id} atelier={ATELIERS[id]} selection={milkshake ? undefined : selection} />}
            {id === 'glaces' && <AtelierMilkshake selection={milkshake ? selection : undefined} />}
            {SERVICES[id] && <AtelierBoisson key={id} rubrique={id} selection={selection} />}
          </div>
        )}
        {!pizzas && <h2 id="choix" className="mb-2 scroll-mt-14 text-3xl print:hidden md:scroll-mt-16 md:text-4xl">Sur la carte</h2>}
        <ul className={`gap-x-12 ${pizzas ? 'hidden print:grid' : 'grid'} lg:grid-cols-2 print:grid-cols-2`}>
          {plats.map(p => <LignePlat key={p.nom} {...p} id={ancre(p.nom)} atelier={lienAtelier(id, p.nom)} />)}
        </ul>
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
