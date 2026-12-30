import { Undo2 } from 'lucide-react'
import { useCommande } from '@/contexts/commande'

/** Après un retrait, on peut revenir en arrière. */
export function Annulation() {
  const { annuler, nombre } = useCommande()
  return (
    <div role="status">
      {annuler && <p className="flex flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-muted py-1.5 pl-5 pr-2">{nombre ? 'Article retiré.' : 'Tout a été retiré.'}<button type="button" onClick={annuler} className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold underline underline-offset-4"><Undo2 aria-hidden className="size-4" />Annuler</button></p>}
    </div>
  )
}
