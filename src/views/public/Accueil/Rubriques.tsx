import { Link } from 'react-router'
import { TuileRubrique } from '@/components/carte/TuileRubrique'
import { CARTE } from '@/constants/carte'

const CHOISIES = ['pizzas', 'chawarmas', 'viandes', 'petit-dejeuner-libanais', 'crepes', 'burgers', 'gaufres', 'jus']

/** L'entrée directe vers les pages phares de la carte. */
export const Rubriques = () => (
  <section aria-labelledby="titre-rubriques" className="mx-auto max-w-7xl px-5 pb-24 pt-10 md:px-10 md:pb-32">
    <div className="flex flex-wrap items-end justify-between gap-6">
      <h2 id="titre-rubriques" className="text-5xl leading-none text-persil-vif md:text-7xl">Une envie de quoi ?</h2>
      <Link to="/carte" className="bouton-plein">Les {CARTE.length} rubriques</Link>
    </div>
    <ul className="mt-8 grid grid-cols-2 gap-3 md:mt-12 md:grid-cols-4 md:gap-5">{CHOISIES.map(id => <TuileRubrique key={id} {...CARTE.find(r => r.id === id)!} />)}</ul>
  </section>
)
