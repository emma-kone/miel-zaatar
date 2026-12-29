import { useCommande } from '@/contexts/commande'
import type { Bloc, PageCarnet as Contenu } from '@/utils/pagination'
import { francs, intitule } from '@/utils/format'
import type { Plat } from '@/constants/carte'
import { PhotoPlat } from '@/components/carte/PhotoPlat'

const Prix = ({ nom, prix, taille }: { nom: string; prix: number; taille?: string }) => {
  const { lignes, ajouter } = useCommande()
  const ligne = intitule(nom, taille), quantite = lignes.find(l => l.nom === ligne)?.quantite
  return (
    <button type="button" onClick={() => ajouter(ligne, prix)} aria-label={`Ajouter ${ligne}, ${francs(prix)} francs${quantite ? `, déjà ${quantite} dans la commande` : ''}`}
      className={`shrink-0 whitespace-nowrap rounded-full px-[1.6cqw] py-[.5cqw] font-bold tabular-nums transition-colors ${quantite ? 'bg-cerise text-creme' : 'text-cerise hover:bg-dragee-clair'}`}>
      {taille && <span className="font-normal">{taille} </span>}{francs(prix)} F{quantite ? ` ×${quantite}` : ''}
    </button>
  )
}

const Ligne = ({ nom, photo, detail, prix, proche }: Plat & { proche: boolean }) => (
  <li className="mb-[2.6cqw] flex flex-wrap items-center gap-x-[2.5cqw] text-[4.1cqw] leading-[5.5cqw]">
    <span className="size-[14cqw] shrink-0 rounded-full bg-[#ecdcc0]">{proche && <PhotoPlat nom={photo} className="size-full ring-1 ring-[#c8944a]/60" />}</span>
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline gap-[1.5cqw]">
        <span className="font-semibold">{nom}</span>
        {prix.length === 1 && <><span aria-hidden className="min-w-[3cqw] flex-1 border-b-2 border-dotted border-encre/30" /><Prix nom={nom} {...prix[0]} /></>}
      </div>
      {detail && <p className="text-[3.6cqw] leading-[4.7cqw] text-[#6f4a42]">{detail}</p>}
    </div>
    {prix.length > 1 && <div className="-mx-[1.6cqw] mt-[.8cqw] flex basis-full justify-between text-[3.45cqw]">{prix.map(p => <Prix key={p.prix} nom={nom} {...p} />)}</div>}
  </li>
)

const Rubrique = ({ rubrique, plats, suite, proche }: Bloc & { proche: boolean }) => (
  <section className="mb-[4cqw]">
    <h3 className={`mb-[2.5cqw] text-[7.6cqw] leading-[1.15] ${rubrique.univers === 'sale' ? 'text-persil-vif' : 'text-cerise'}`}>{rubrique.titre}{suite && <span className="font-sans text-[3.6cqw]"> (suite)</span>}</h3>
    <ul>{plats.map(p => <Ligne key={p.nom} {...p} proche={proche} />)}</ul>
  </section>
)

/** `proche` : la page est à portée de feuilletage, ses photos peuvent se charger. */
export const PageCarnet = ({ contenu, numero, proche }: { contenu: Contenu; numero: number; proche: boolean }) => (
  <>
    {contenu.map(bloc => <Rubrique key={bloc.rubrique.id} {...bloc} proche={proche} />)}
    <span className="absolute inset-x-0 bottom-[4.6cqw] text-center text-[3.4cqw] tabular-nums text-[#6f4a42]">{numero}</span>
  </>
)
