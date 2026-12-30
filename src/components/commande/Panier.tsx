import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useCommande } from '@/contexts/commande'
import { francs } from '@/utils/format'
import { Annulation } from './Annulation'
import { LigneCommande } from './LigneCommande'

/** Le coup d'œil sur la commande, sans quitter la page ; elle se termine sur `/commande`. */
export function Panier() {
  const { lignes, nombre, total, ouvert, setOuvert } = useCommande()
  const dialogue = useRef<HTMLDialogElement>(null)
  const fermer = () => setOuvert(false)

  useEffect(() => {
    const d = dialogue.current!
    if (ouvert && !d.open) d.showModal()
    else if (!ouvert && d.open) d.close()
  }, [ouvert])

  return (
    <dialog ref={dialogue} aria-labelledby="titre-panier" onClose={fermer} onClick={e => e.target === dialogue.current && fermer()}
      className="ml-auto mr-0 h-dvh max-h-none w-full max-w-md bg-creme text-encre backdrop:bg-encre/60 open:flex">
      <div className="flex w-full flex-col">
        <div className="flex items-center justify-between p-5">
          <h2 id="titre-panier" className="text-3xl">Ma commande</h2>
          <button type="button" aria-label="Fermer" onClick={fermer} className="grid size-11 place-items-center rounded-full hover:bg-muted"><X aria-hidden /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          <Annulation />
          {nombre ? <ul className="divide-y divide-border">{lignes.map(l => <LigneCommande key={l.nom} ligne={l} />)}</ul> : (
            <div className="pt-4">
              <p className="mb-6 text-lg">Votre commande est vide. Choisissez vos plats, puis envoyez-les au restaurant par WhatsApp.</p>
              <Link to="/carte" onClick={fermer} className="bouton-plein">Voir la carte</Link>
            </div>
          )}
        </div>
        {nombre > 0 && (
          <div className="space-y-3 border-t border-border p-5">
            <p className="flex items-baseline justify-between text-lg">Total<strong className="font-titre text-3xl font-normal tabular-nums">{francs(total)} F</strong></p>
            <Link to="/commande" onClick={fermer} className="bouton-plein w-full">Terminer ma commande</Link>
          </div>
        )}
      </div>
    </dialog>
  )
}
