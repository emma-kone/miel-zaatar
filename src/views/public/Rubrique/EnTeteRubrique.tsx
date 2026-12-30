import { ArrowLeft, WandSparkles } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { APPARENCES } from '@/constants/apparences'
import type { Rubrique } from '@/constants/carte'
import { photoPlat } from '@/utils/commande'
import { ancre, aPartirDe, francs } from '@/utils/format'
import { aUnAtelier, lienAtelier } from '@/utils/personnaliser'

/** Places des petites assiettes autour de la grande : gauche, haut, diamètre (em). */
const PLACES = [[0, 12.5, 9.2], [8.8, 18.6, 7.8], [25, 15.8, 7.4], [26.2, 1.6, 6.6]]
const place = ([x, y, d]: number[], i: number) => ({ '--x': `${x}em`, '--y': `${y}em`, '--d': `${d}em`, animationDelay: `${i * 70}ms` }) as CSSProperties
const ASSIETTE = 'pose shrink-0 rounded-full max-md:size-19 max-md:not-first:-ml-3 md:absolute md:left-(--x) md:top-(--y) md:size-(--d) border-[3px] md:border-[.35em] border-(--fond) bg-(--fond)'

/** L'ouverture d'une rubrique : son nom, et ses plats servis sur la table. Chaque petite assiette mène à son plat. */
export function EnTeteRubrique({ id, titre, plats }: Rubrique) {
  const { fond, encre, image } = APPARENCES[id]
  const assiettes = plats.filter((p, i) => plats.findIndex(q => q.photo === p.photo) === i).slice(0, PLACES.length)
  return (
    <header style={{ background: fond, color: encre, '--fond': fond } as CSSProperties} className="overflow-hidden print:bg-transparent!">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 pb-7 pt-24 md:min-h-[33rem] md:flex-row md:items-center md:justify-between md:px-10 md:pb-10 md:pt-28 print:min-h-0 print:p-0">
        <div className="flex flex-col items-start md:min-w-0 md:flex-1">
          <Link to="/carte" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline print:hidden"><ArrowLeft aria-hidden className="size-5" />Toute la carte</Link>
          <h1 style={{ '--mot': Math.max(...titre.split(/[\s-]/).map(m => m.length)) } as CSSProperties} className="mt-2 text-[min(3.2rem,13vw)] leading-[.95] md:mt-5 md:text-[min(6rem,calc(min(64vw,73rem)/var(--mot)))]">{titre}</h1>
          <p className="mt-3 text-lg font-medium md:mt-5 md:text-xl">{plats.length} choix, {aPartirDe(plats)}</p>
          <div className="mt-5 flex flex-wrap gap-2 md:mt-8 print:hidden">
            {aUnAtelier(id) && id !== 'pizzas' && <Link to="#personnaliser" replace className="bouton-clair max-sm:px-4"><WandSparkles aria-hidden className="size-5" />{id.startsWith('boissons') || id === 'jus' ? 'Se faire servir' : 'Je compose'}</Link>}
            <Link to="#choix" replace className="bouton max-sm:px-4 border-2 border-current py-2.5 hover:bg-[color-mix(in_srgb,currentColor_12%,transparent)]">Voir les {plats.length} choix</Link>
          </div>
        </div>
        <ul aria-label={`Quelques plats : ${titre}`} className="flex items-center md:relative md:h-[26.5em] md:w-[33em] md:shrink-0 md:text-[min(1.06rem,1.35vw)] print:hidden">
          <li style={place([7.6, 1.2, 19.6], 0)} className={ASSIETTE}><img src={image} alt="" fetchPriority="high" className="size-full rounded-full object-cover" /></li>
          {assiettes.map(({ nom, photo, prix: [{ prix }] }, i) => (
            <li key={nom} style={place(PLACES[i], i + 1)} className={`${ASSIETTE} hover:z-10 focus-within:z-10`}>
              <Link to={lienAtelier(id, nom) ?? `#${ancre(nom)}`} replace aria-label={`${nom}, ${francs(prix)} francs`} className="group block size-full rounded-full">
                <img src={photoPlat(photo)} alt="" className="size-full rounded-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none" />
                <span aria-hidden className="pointer-events-none absolute left-1/2 top-full hidden w-max -translate-x-1/2 -translate-y-1/2 rounded-full bg-creme px-4 py-2 text-base font-semibold text-encre opacity-0 shadow-[0_4px_16px_rgb(53_18_26/.2)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 md:block">{nom}, {francs(prix)} F</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  )
}
