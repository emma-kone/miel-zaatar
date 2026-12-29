import { X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Choix } from '@/components/common/Choix'
import { Compteur } from '@/components/common/Compteur'
import { MENTION_DEMO, NOM, tarifLivraison, ZONES } from '@/constants/infos'
import { useCommande } from '@/contexts/commande'
import { francs } from '@/utils/format'
import { ouvrirWhatsApp } from '@/utils/whatsapp'

const MODES = ['Sur place', 'À emporter', 'Livraison'] as const
const AUTRE = 'Autre quartier'

export function Panier() {
  const { lignes, nombre, total, changer, vider, ouvert, setOuvert } = useCommande()
  const dialogue = useRef<HTMLDialogElement>(null)
  const [mode, setMode] = useState<(typeof MODES)[number]>('Sur place')
  const [quartier, setQuartier] = useState('')

  useEffect(() => {
    const d = dialogue.current!
    if (ouvert && !d.open) d.showModal()
    else if (!ouvert && d.open) d.close()
  }, [ouvert])

  const livraison = mode === 'Livraison'
  const frais = livraison ? tarifLivraison(quartier) : 0

  const envoyer = (e: React.FormEvent) => {
    e.preventDefault()
    ouvrirWhatsApp([
      `Bonjour ${NOM}, je voudrais commander :`,
      ...lignes.map(l => `${l.quantite} x ${l.nom} : ${francs(l.quantite * l.prix)} F`),
      '',
      livraison ? `Livraison à ${quartier} : ${frais ? `${francs(frais)} F` : 'tarif à confirmer'}` : mode,
      `Total : ${francs(total + (frais ?? 0))} F${livraison && !frais ? ' + livraison' : ''}`,
    ].join('\n'))
  }

  return (
    <dialog ref={dialogue} aria-labelledby="titre-panier" onClose={() => setOuvert(false)} onClick={e => e.target === dialogue.current && setOuvert(false)}
      className="ml-auto mr-0 h-dvh max-h-none w-full max-w-md bg-creme text-encre backdrop:bg-encre/60 open:flex">
      <div className="flex w-full flex-col">
        <div className="flex items-center justify-between p-5">
          <h2 id="titre-panier" className="text-3xl">Ma commande</h2>
          <button type="button" aria-label="Fermer" onClick={() => setOuvert(false)} className="grid size-11 place-items-center rounded-full hover:bg-muted"><X aria-hidden /></button>
        </div>
        {!nombre ? (
          <div className="p-5">
            <p className="mb-6 text-lg">Votre commande est vide. Choisissez vos plats, puis envoyez-les au restaurant par WhatsApp.</p>
            <Link to="/carte" onClick={() => setOuvert(false)} className="bouton-plein">Voir la carte</Link>
          </div>
        ) : (
          <form onSubmit={envoyer} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-6 overflow-y-auto px-5 pb-6">
              <ul className="divide-y divide-border">
                {lignes.map(l => (
                  <li key={l.nom} className="flex items-center justify-between gap-3 py-3">
                    <span><span className="font-semibold">{l.nom}</span><br /><span className="tabular-nums text-muted-foreground">{francs(l.prix * l.quantite)} F</span></span>
                    <Compteur valeur={l.quantite} libelle={l.nom} onChange={q => changer(l.nom, q)} />
                  </li>
                ))}
              </ul>
              <Choix legende="Comment la récupérer ?" nom="mode" options={MODES} valeur={mode} onChange={setMode} />
              {livraison && (
                <label className="block font-semibold">Votre quartier
                  <select required value={quartier} onChange={e => setQuartier(e.target.value)} className="champ mt-2 font-normal">
                    <option value="">Choisir</option>
                    {ZONES.map(z => <optgroup key={z.tarif} label={`Livraison ${francs(z.tarif)} F`}>{z.quartiers.map(q => <option key={q}>{q}</option>)}</optgroup>)}
                    <option>{AUTRE}</option>
                  </select>
                  <span className="mt-2 block font-normal text-muted-foreground">{quartier === AUTRE ? 'Le restaurant vous confirmera le tarif.' : 'Livraison tous les jours de 8h à 22h.'}</span>
                </label>
              )}
              <button type="button" onClick={vider} className="py-2 underline underline-offset-4">Vider la commande</button>
            </div>
            <div className="space-y-3 border-t border-border p-5">
              <p className="flex items-baseline justify-between text-lg">Total<strong className="font-titre text-3xl font-normal tabular-nums">{francs(total + (frais ?? 0))} F</strong></p>
              <button className="bouton-plein w-full">Envoyer sur WhatsApp</button>
              <p className="text-sm text-muted-foreground">{MENTION_DEMO}</p>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}
