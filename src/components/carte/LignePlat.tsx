import { Plus, WandSparkles } from 'lucide-react'
import { Link } from 'react-router'
import type { Plat } from '@/constants/carte'
import { useCommande } from '@/contexts/commande'
import { francs, intitule } from '@/utils/format'
import { PhotoPlat } from './PhotoPlat'

/** Un plat et ses prix. `atelier` : l'adresse où le personnaliser, quand un atelier sait le faire. */
export function LignePlat({ nom, photo, detail, prix, id, atelier }: Plat & { id?: string; atelier?: string }) {
  const { lignes, ajouter } = useCommande()
  return (
    <li id={id} className="scroll-mt-16 rounded-t-2xl target:bg-muted grid grid-cols-[5.5rem_1fr] items-center gap-x-4 gap-y-2 border-b border-border py-4 sm:grid-cols-[6.5rem_1fr_auto] print:flex print:justify-between print:break-inside-avoid print:py-1">
      <PhotoPlat nom={photo} className="row-span-2 size-22 sm:size-26 print:hidden" />
      <div className={prix.length > 1 ? 'sm:col-span-2' : 'sm:row-span-2'}>
        <h3 className="font-sans text-lg font-semibold">{nom}</h3>
        {detail && <p className="text-muted-foreground">{detail}</p>}
        {atelier && <Link to={atelier} className="inline-flex min-h-11 items-center gap-2 font-semibold text-cerise underline-offset-4 hover:underline print:hidden"><WandSparkles aria-hidden className="size-4" />Personnaliser<span className="sr-only"> : {nom}</span></Link>}
      </div>
      <div className={`flex shrink-0 flex-wrap gap-2 ${prix.length > 1 ? 'sm:col-span-2' : 'sm:row-span-2'}`}>
        {prix.map(({ prix: montant, taille }) => {
          const ligne = intitule(nom, taille)
          const quantite = lignes.find(l => l.nom === ligne)?.quantite
          return (
            <button key={ligne} type="button" onClick={() => ajouter(ligne, montant)} aria-label={`Ajouter ${ligne}, ${francs(montant)} francs${quantite ? `, déjà ${quantite} dans la commande` : ''}`}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 print:min-h-0 print:border-0 print:px-1 font-semibold tabular-nums transition-colors ${quantite ? 'border-cerise bg-cerise text-creme' : 'border-border bg-card hover:border-cerise'}`}>
              {taille && <span className="font-normal">{taille}</span>}{francs(montant)} F
              {quantite ? <span aria-hidden>×{quantite}</span> : <Plus aria-hidden className="size-4 print:hidden" />}
            </button>
          )
        })}
      </div>
    </li>
  )
}
