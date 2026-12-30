import { Bike, Plus, ShoppingBag, Utensils } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { PhotoPlat } from '@/components/carte/PhotoPlat'
import { Annulation } from '@/components/commande/Annulation'
import { LigneCommande } from '@/components/commande/LigneCommande'
import { ReceiptCheckout } from '@/components/ui/receipt-checkout'
import { MENTION_DEMO, NOM, tarifLivraison, ZONES } from '@/constants/infos'
import { useCommande } from '@/contexts/commande'
import { lireLigne, suggerer } from '@/utils/commande'
import { francs, intitule } from '@/utils/format'
import { ouvrirWhatsApp } from '@/utils/whatsapp'

const MODES = [
  { nom: 'Sur place', detail: 'Servi à table', Icone: Utensils },
  { nom: 'À emporter', detail: 'À retirer au restaurant', Icone: ShoppingBag },
  { nom: 'Livraison', detail: `Dès ${ZONES[0].tarif} F, de 8h à 22h`, Icone: Bike },
] as const
const AUTRE = 'Autre quartier'

/** La commande à relire, à compléter et à valider ; le reçu sort une fois la commande validée. */
export function Commande() {
  const { lignes, nombre, total, ajouter, vider } = useCommande()
  const [mode, setMode] = useState<(typeof MODES)[number]['nom']>('Sur place')
  const [quartier, setQuartier] = useState('')
  const [repere, setRepere] = useState('')
  const [heure, setHeure] = useState('')
  const [note, setNote] = useState('')
  const [validation, setValidation] = useState({ message: '', date: '' })
  const cote = useRef<HTMLElement>(null)

  const livraison = mode === 'Livraison', frais = livraison ? tarifLivraison(quartier) : 0
  const montant = `${francs(total + (frais ?? 0))} F`, tarif = frais ? `${francs(frais)} F` : 'à confirmer'
  const message = [
    `Bonjour ${NOM}, je voudrais commander :`,
    ...lignes.map(l => `${l.quantite} x ${l.nom} : ${francs(l.quantite * l.prix)} F`),
    '',
    livraison ? `Livraison à ${quartier}${repere && `, ${repere}`} : ${frais ? tarif : 'tarif à confirmer'}` : mode,
    heure ? `Pour ${heure}` : 'Dès que possible',
    note && `Note : ${note}`,
    `Total : ${montant}${livraison && !frais ? ' + livraison' : ''}`,
  ].filter((l, i) => l || i === lignes.length + 1).join('\n')

  // le reçu vaut pour la commande validée : la moindre modification le retire
  const validee = validation.message === message
  const resume: [string, string][] = [...(livraison ? [['Sous-total', `${francs(total)} F`], ['Livraison', quartier ? tarif : 'selon le quartier']] as [string, string][] : [['Retrait', mode] as [string, string]]), ['Pour', heure || 'dès que possible']]

  useEffect(() => { if (validation.message) { cote.current?.focus({ preventScroll: true }); cote.current?.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' }) } }, [validation])
  useEffect(() => { if (!nombre) scrollTo(0, 0) }, [nombre])

  const valider = (e: React.FormEvent) => {
    e.preventDefault()
    ouvrirWhatsApp(message)
    if (!validee) setValidation({ message, date: new Date().toLocaleString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) })
  }

  if (!nombre) return (
    <div id="contenu" className="mx-auto min-h-[70dvh] max-w-3xl px-5 pb-20 pt-32 md:pt-44">
      <h1 className="text-5xl md:text-7xl">Votre commande est vide</h1>
      <p className="my-6 max-w-lg text-xl">Choisissez vos plats sur la carte, ou composez votre pizza, votre crêpe ou votre milkshake.</p>
      <Annulation />
      <Link to="/carte" className="bouton-plein mt-6">Voir la carte</Link>
    </div>
  )

  return (
    <div id="contenu" className="mx-auto max-w-7xl px-5 pb-20 pt-28 md:px-10 md:pt-36">
      <h1 className="text-5xl md:text-7xl">Votre commande</h1>
      <form id="commande" onSubmit={valider} className="mt-6 grid items-start gap-x-14 gap-y-12 md:mt-10 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-12">
          <section aria-label="Articles">
            <Annulation />
            <ul className="divide-y divide-border">{lignes.map(l => <LigneCommande key={l.nom} ligne={l} grande />)}</ul>
            <div className="mt-3 flex flex-wrap gap-x-6"><Link to="/carte" className="py-2.5 font-semibold underline underline-offset-4">Ajouter autre chose</Link><button type="button" onClick={vider} className="py-2.5 text-muted-foreground underline underline-offset-4">Vider la commande</button></div>
          </section>

          <Idees lignes={lignes} ajouter={ajouter} />

          <fieldset>
            <legend className="mb-4 font-titre text-3xl">Comment la récupérer ?</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              {MODES.map(({ nom, detail, Icone }) => (
                <label key={nom} className="flex cursor-pointer items-center gap-4 rounded-3xl border-2 border-transparent bg-card p-4 shadow-[0_4px_16px_rgb(53_18_26/.08)] transition-colors has-checked:border-cerise has-checked:bg-dragee-clair has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring sm:flex-col sm:items-start sm:gap-3">
                  <input type="radio" name="mode" value={nom} checked={nom === mode} onChange={() => setMode(nom)} className="sr-only" />
                  <Icone aria-hidden className="size-7 shrink-0 text-cerise" /><span><span className="block text-lg font-semibold">{nom}</span><span className="text-muted-foreground">{detail}</span></span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-5 font-semibold sm:grid-cols-2">
            {livraison && <>
              <label>Votre quartier
                <select required value={quartier} onChange={e => setQuartier(e.target.value)} className="champ mt-2 font-normal">
                  <option value="">Choisir</option>
                  {ZONES.map(z => <optgroup key={z.tarif} label={`Livraison ${francs(z.tarif)} F`}>{z.quartiers.map(q => <option key={q}>{q}</option>)}</optgroup>)}
                  <option>{AUTRE}</option>
                </select>
                {quartier === AUTRE && <span className="mt-2 block font-normal text-muted-foreground">Le restaurant vous confirmera le tarif.</span>}
              </label>
              <label>Un repère pour le livreur
                <input required value={repere} onChange={e => setRepere(e.target.value)} placeholder="Face à la pharmacie, portail vert" className="champ mt-2 font-normal" />
              </label>
            </>}
            <label>Pour quelle heure ? <span className="font-normal text-muted-foreground">(facultatif)</span>
              <input type="time" min="08:00" max={livraison ? '22:00' : '23:59'} value={heure} onChange={e => setHeure(e.target.value)} className="champ mt-2 font-normal" />
              <span className="mt-2 block font-normal text-muted-foreground">{livraison ? 'Livraison de 8h à 22h.' : 'Ouvert de 8h à minuit.'} Sans heure, c'est dès que possible.</span>
            </label>
            <label>Une précision pour la cuisine <span className="font-normal text-muted-foreground">(facultatif)</span>
              <textarea rows={2} maxLength={300} value={note} onChange={e => setNote(e.target.value)} placeholder="Sans oignon, peu de sucre" className="champ mt-2 font-normal" />
            </label>
          </div>
        </div>

        <aside ref={cote} tabIndex={-1} aria-label={validee ? 'Votre reçu' : 'Récapitulatif'} className="scroll-mt-24 rounded-[2rem] bg-cerise px-3 pb-4 pt-6 outline-none sm:px-6 lg:sticky lg:top-28 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto">
          {validee
            ? <ReceiptCheckout enseigne={NOM} mention="Yamoussoukro" date={validation.date} total={montant} resume={resume} action="Rouvrir WhatsApp" tampon={{ mot: 'Commande validée', texte: 'Dans WhatsApp, appuyez sur Envoyer pour la transmettre au restaurant.' }}
              articles={lignes.map(l => { const { titre, details, aConfirmer } = lireLigne(l); return { nom: titre, detail: [details, aConfirmer && 'prix à confirmer'].filter(Boolean).join(', '), quantite: l.quantite, prix: l.prix } })} />
            : <div className="px-3 text-creme">
              <h2 className="text-3xl">Récapitulatif</h2>
              <dl className="mt-4 text-lg">
                {[['Articles', String(nombre)], ...resume].map(([nom, valeur]) => <div key={nom} className="flex justify-between gap-4 border-b border-creme/25 py-2.5"><dt>{nom}</dt><dd className="text-right font-semibold tabular-nums">{valeur}</dd></div>)}
                <div className="flex items-baseline justify-between gap-4 pt-4 font-titre text-3xl"><dt>Total</dt><dd className="tabular-nums">{montant}</dd></div>
              </dl>
              <button className="bouton-clair mt-6 w-full text-lg">Valider la commande</button>
              <p className="mt-3 text-center text-balance">{validation.message ? 'Vous avez modifié votre commande : validez-la à nouveau pour obtenir le bon reçu.' : 'WhatsApp s\'ouvre avec votre commande, et votre reçu sort.'}</p>
            </div>}
          <p className="mx-auto max-w-sm px-3 pt-3 text-center text-sm text-creme">{MENTION_DEMO}</p>
        </aside>
      </form>
    </div>
  )
}

/** Ce qui manque encore au repas, à ajouter d'un geste. */
function Idees({ lignes, ajouter }: Pick<ReturnType<typeof useCommande>, 'lignes' | 'ajouter'>) {
  const idees = suggerer(lignes)
  if (!idees.length) return null
  return (
    <section aria-labelledby="idees">
      <h2 id="idees" className="mb-4 text-3xl">Avec ça ?</h2>
      <ul className="grid gap-3 sm:grid-cols-3">
        {idees.map(({ nom, photo, prix: [{ prix, taille }] }) => (
          <li key={nom}>
            <button type="button" onClick={() => ajouter(intitule(nom, taille), prix)} aria-label={`Ajouter ${intitule(nom, taille)}, ${francs(prix)} francs`} className="flex h-full w-full items-center gap-3 rounded-3xl bg-card p-2.5 pr-4 text-left shadow-[0_4px_16px_rgb(53_18_26/.08)] transition-transform active:scale-[.97] motion-reduce:transition-none">
              <PhotoPlat nom={photo} className="size-14 shrink-0" />
              <span className="flex-1 font-semibold leading-tight">{nom}<span className="block font-normal tabular-nums text-muted-foreground">{francs(prix)} F</span></span>
              <Plus aria-hidden className="size-5 shrink-0 text-cerise" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
