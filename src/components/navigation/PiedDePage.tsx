import { Link } from 'react-router'
import { CARTE } from '@/constants/carte'
import { MENTION_DEMO } from '@/constants/infos'

export const PiedDePage = () => (
  <footer className="cote-sale bg-background px-5 pb-28 pt-20 text-foreground md:px-10 md:pb-12 print:hidden">
    <nav aria-label="Toutes les rubriques" className="mx-auto mb-16 max-w-7xl border-b border-border pb-12">
      <ul className="gap-x-8 text-lg max-md:columns-2 md:columns-4 lg:columns-5">
        {CARTE.map(({ id, titre }) => <li key={id} className="break-inside-avoid"><Link to={`/carte/${id}`} className="inline-block py-1.5 leading-snug underline-offset-4 hover:underline">{titre}</Link></li>)}
      </ul>
    </nav>
    <div className="mx-auto grid max-w-7xl gap-12 md:grid-cols-[2fr_1fr]">
      <div>
        <p className="font-titre text-5xl leading-none md:text-7xl"><span className="text-dragee">Miel</span> &amp; Zaatar</p>
        <p className="mt-5 max-w-sm text-lg">Restaurant libanais, fast-food et pâtisserie. Yamoussoukro.</p>
        <p className="mt-2 text-lg">Ouvert tous les jours de 8h à minuit.</p>
        <p className="mt-6 max-w-sm text-muted-foreground">{MENTION_DEMO}</p>
      </div>
      <ul className="space-y-1 text-lg [&_a]:inline-block [&_a]:py-1.5 [&_a]:underline-offset-4 hover:[&_a]:underline">
        <li><Link to="/carte">Toute la carte</Link></li>
        <li><Link to="/#gateaux">Commander un gâteau</Link></li>
        <li><Link to="/#livraison">Livraison</Link></li>
        <li><Link to="/#reserver">Réserver une table</Link></li>
      </ul>
    </div>
  </footer>
)
