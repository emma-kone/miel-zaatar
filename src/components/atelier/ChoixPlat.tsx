import { Link } from 'react-router'
import { PhotoPlat } from '@/components/carte/PhotoPlat'
import { Rail } from '@/components/common/Rail'
import type { Plat } from '@/constants/carte'
import { francs } from '@/utils/format'
import { lienAtelier } from '@/utils/personnaliser'

/** Les plats de la rubrique : en choisir un remplit l'atelier avec ses ingrédients. */
export const ChoixPlat = ({ rubrique, plats, choisi }: { rubrique: string; plats: Plat[]; choisi?: string }) => (
  <div className="-mx-5 mb-8 md:mx-0">
    <p className="mb-2 px-5 font-semibold text-balance md:px-0">Partez d'un plat, puis changez ce que vous voulez.</p>
    <Rail etiquette="Partir d'un plat de la carte" actif={choisi} className="gap-2 px-5 py-1 md:px-1">
      {plats.map(({ nom, photo, prix: [{ prix }] }) => {
        const lien = lienAtelier(rubrique, nom)
        return lien && (
          <li key={nom} className="shrink-0">
            <Link to={lien} replace aria-current={nom === choisi ? 'true' : undefined}
              className="flex min-h-16 items-center gap-3 rounded-full border-2 border-transparent bg-card py-1.5 pl-1.5 pr-5 leading-tight shadow-[0_2px_10px_rgb(53_18_26/.08)] transition-colors hover:border-border focus-visible:-outline-offset-3 aria-[current]:border-tomate">
              <PhotoPlat nom={photo} className="size-13" />
              <span><span className="block whitespace-nowrap font-semibold">{nom}</span><span className="tabular-nums text-muted-foreground">{francs(prix)} F</span></span>
            </Link>
          </li>
        )
      })}
    </Rail>
  </div>
)
