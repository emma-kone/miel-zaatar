import { Compteur } from '@/components/common/Compteur'
import { useCommande, type Ligne } from '@/contexts/commande'
import { lireLigne, photoLigne } from '@/utils/commande'
import { francs } from '@/utils/format'

/** Un article : sa photo, sa composition, son prix et sa quantité. À zéro, il quitte la commande. */
export function LigneCommande({ ligne, grande = false }: { ligne: Ligne; grande?: boolean }) {
  const { changer } = useCommande()
  const { titre, details, aConfirmer } = lireLigne(ligne), photo = photoLigne(ligne)
  return (
    <li className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-2 py-4 ${grande ? 'sm:grid-cols-[auto_1fr_auto_6.5rem]' : ''}`}>
      <span className={`shrink-0 overflow-hidden rounded-2xl bg-muted ${grande ? 'size-20 sm:size-24' : 'size-16'}`}>{photo && <img src={photo} alt="" className="size-full object-cover" />}</span>
      <div className="min-w-0 self-center max-sm:col-span-2">
        <p className={`font-semibold leading-tight ${grande ? 'text-lg' : ''}`}>{titre}</p>
        {details && <p className="mt-0.5 leading-snug text-muted-foreground first-letter:uppercase">{details}</p>}
        <p className="mt-1 tabular-nums text-muted-foreground">{francs(ligne.prix)} F{ligne.quantite > 1 && ' l’unité'}{aConfirmer && ', à confirmer'}</p>
      </div>
      <div className="max-sm:col-start-2"><Compteur valeur={ligne.quantite} libelle={titre} onChange={q => changer(ligne.nom, q)} /></div>
      <p className={`text-right text-lg font-semibold tabular-nums ${grande ? '' : 'sm:hidden'}`}>{francs(ligne.prix * ligne.quantite)} F</p>
    </li>
  )
}
