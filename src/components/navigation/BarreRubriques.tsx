import { NavLink } from 'react-router'
import { PhotoPlat } from '@/components/carte/PhotoPlat'
import { Rail } from '@/components/common/Rail'
import { APPARENCES } from '@/constants/apparences'
import { CARTE } from '@/constants/carte'

/** Toutes les rubriques, en photo, du salé aux boissons. Celle qu'on lit porte ses propres couleurs. */
export const BarreRubriques = ({ rubrique }: { rubrique: string }) => (
  <nav aria-label="Rubriques" className="sticky top-[4.25rem] z-20 border-b border-border bg-creme md:top-20 print:hidden">
    <div className="mx-auto max-w-7xl md:px-6">
      <Rail etiquette="Rubriques de la carte" actif={rubrique} className="gap-1 px-4 py-2">
        {CARTE.map(({ id, titre, univers, plats }, i) => (
          <li key={id} className={`shrink-0 ${i && CARTE[i - 1].univers !== univers ? 'ml-2 border-l border-border pl-3' : ''}`}>
            <NavLink to={`/carte/${id}`} style={({ isActive }) => isActive ? { background: APPARENCES[id].fond, color: APPARENCES[id].encre } : undefined}
              className="group flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-full py-1 pl-1 pr-4 font-medium transition-colors duration-300 hover:bg-muted focus-visible:-outline-offset-3 aria-[current]:font-semibold">
              <PhotoPlat nom={plats[0].photo} className="size-9 transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />{titre}
            </NavLink>
          </li>
        ))}
      </Rail>
    </div>
  </nav>
)
