import { Link } from 'react-router'
import { APPARENCES } from '@/constants/apparences'
import type { Rubrique } from '@/constants/carte'
import { aPartirDe } from '@/utils/format'

/** Une rubrique de la carte, aux couleurs de sa page. */
export function TuileRubrique({ id, titre, plats }: Rubrique) {
  const { fond, encre, image } = APPARENCES[id]
  return (
    <li>
      <Link to={`/carte/${id}`} style={{ background: fond, color: encre }} className="group relative flex h-60 flex-col gap-2 overflow-hidden rounded-3xl p-4 md:h-80 md:p-6">
        <img src={image} alt="" loading="lazy" className="absolute -bottom-7 -right-7 size-36 rounded-full object-cover transition-transform duration-500 ease-out group-hover:-rotate-12 group-hover:scale-110 motion-reduce:transition-none md:-bottom-10 md:-right-9 md:size-58" />
        <span className="relative max-w-[10ch] font-titre text-[1.4rem] leading-[1.05] md:text-[2.1rem]">{titre}</span>
        <span className="relative whitespace-nowrap font-medium leading-snug max-md:text-[.95rem]">{plats.length} choix<br />{aPartirDe(plats)}</span>
      </Link>
    </li>
  )
}
