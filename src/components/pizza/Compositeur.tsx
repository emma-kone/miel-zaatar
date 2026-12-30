import { Check, Dices, Plus, RotateCcw } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Suite, type Etape } from '@/components/atelier/Suite'
import { Emballage } from '@/components/emballage/Emballage'
import { FROMAGES, GARNITURES, GROUPES, SAUCES, TAILLES, type Garniture, type Recette, type Taille } from '@/constants/pizzas'
import { useCommande } from '@/contexts/commande'
import { francs, intitule } from '@/utils/format'
import { decrire, estimer, photographier, PORTIONS, prixDe, reconnaitre } from '@/utils/pizza'
import { vignette } from '@/utils/vignette'
import { ChoixTaille } from './ChoixTaille'
import { PizzaVue } from './PizzaVue'

const ONGLETS = [...GROUPES, 'Base'] as const
const ECHELLE: Record<Taille, number> = { petite: 0.76, moyenne: 0.87, grande: 0.98 }
const BASES = [
  { titre: 'Sauce', cle: 'sauce', choix: SAUCES },
  { titre: 'Fromage', cle: 'fromage', choix: FROMAGES },
] as const

/** Le client compose sa pizza : chaque ingrédient touché tombe dessus. */
export function Compositeur({ recette, setRecette: changer, taille, setTaille }: { recette: Recette; setRecette: (r: Recette) => void; taille: Taille; setTaille: (t: Taille) => void }) {
  const { ajouter } = useCommande()
  const scene = useRef<HTMLDivElement>(null)
  const [onglet, setOnglet] = useState<(typeof ONGLETS)[number]>('Légumes')
  const [etape, setEtape] = useState<Etape>('composer')
  const setRecette = (r: Recette) => { changer(r); setEtape('composer') }
  const connue = reconnaitre(recette)
  const tarif = (r: Recette, t: Taille) => { const pizza = reconnaitre(r); return pizza ? prixDe(pizza, t) : estimer(r, t)?.prix }
  const disponibles = TAILLES.filter(t => tarif(recette, t))
  const choisie = disponibles.includes(taille) ? taille : 'moyenne'
  const prix = tarif(recette, choisie)!, estimation = connue ? undefined : estimer(recette, choisie)

  const produit = useCallback(() => photographier([recette], ECHELLE[choisie]), [recette, choisie])

  const avec = (id: Garniture): Recette => ({ ...recette, garnitures: [...recette.garnitures, id] })
  const basculer = (id: Garniture) => setRecette(recette.garnitures.includes(id) ? { ...recette, garnitures: recette.garnitures.filter(g => g !== id) } : avec(id))
  const surcout = (id: Garniture) => { const ecart = (tarif(avec(id), choisie) ?? prix) - prix; return ecart > 0 ? `+ ${francs(ecart)} F` : 'compris' }
  const hasard = () => {
    const melange = GARNITURES.map(g => ({ id: g.id, ordre: Math.random() })).sort((a, b) => a.ordre - b.ordre)
    setRecette({ sauce: 'tomate', fromage: 'fromage', garnitures: melange.slice(0, 3 + Math.floor(Math.random() * 2)).map(g => g.id) })
  }
  const commander = () => {
    ajouter(connue ? intitule(connue.nom, choisie) : `${intitule('Pizza composée', choisie)} : ${decrire(recette) || 'pâte nature'}, prix estimé à confirmer`, prix, produit().then(p => vignette(p.toile)))
    setEtape('emballer')
    requestAnimationFrame(() => scene.current?.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' }))
  }

  return (
    <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1.05fr_1fr]">
      <div ref={scene} className="relative scroll-mt-36 overflow-hidden rounded-[2rem] pb-7 pt-5 text-center lg:sticky lg:top-28">
        <div aria-hidden className="absolute left-1/2 top-[-34%] aspect-square w-[150%] -translate-x-1/2 rounded-full bg-[#fbdcc6]" />
        <div className="relative">
          <div aria-live="polite" className="min-h-20 px-4">
            <h3 className="text-3xl leading-tight">{etape === 'prete' ? 'Votre pizza est emballée' : connue ? connue.nom : 'Votre pizza'}</h3>
            <p className="mt-1 font-titre text-5xl tabular-nums text-cerise"><span key={prix} className="prix-change inline-block">{francs(prix)} F</span></p>
            <p className="mx-auto mt-1 max-w-sm text-balance">{etape === 'prete' ? 'Elle est dans votre commande.' : connue ? `Vous avez retrouvé une recette de la carte : ${connue.detail}.` : decrire(recette) || 'Une pâte nature. Ajoutez une sauce et du fromage.'}</p>
          </div>
          <div className="mx-auto w-[min(88%,27rem)] transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: etape === 'composer' ? `scale(${ECHELLE[choisie]})` : undefined }}>
            {etape === 'composer' ? <PizzaVue recette={recette} anime /> : <Emballage boite="pizza" produit={produit} onFin={() => setEtape('prete')} />}
          </div>
          {etape === 'composer' ? <ChoixTaille taille={choisie} onChange={setTaille} disponibles={disponibles} /> : <div className="flex min-h-14 flex-wrap items-center justify-center gap-2 px-4"><Suite etape={etape} encore="Une autre pizza" setEtape={setEtape} /></div>}
          {etape === 'composer' && estimation && <p className="mx-auto mt-2 max-w-sm text-balance px-4">Au prix de la {estimation.pizza.nom.toLowerCase()}, {francs(prixDe(estimation.pizza, choisie)!)} F{estimation.ajouts.map(g => ` + ${g.nom.toLowerCase()} ${francs(g.supplement)} F`)}</p>}
        </div>
      </div>

      <div>
        <div role="tablist" aria-label="Ingrédients" className="flex gap-1 overflow-x-auto">
          {ONGLETS.map(o => (
            <button key={o} role="tab" type="button" id={`onglet-${o}`} aria-controls="ingredients" aria-selected={o === onglet} onClick={() => setOnglet(o)}
              className="min-h-12 shrink-0 rounded-full px-4 font-semibold text-muted-foreground aria-selected:bg-encre aria-selected:text-creme">{o}</button>
          ))}
        </div>
        <div role="tabpanel" id="ingredients" aria-labelledby={`onglet-${onglet}`} className="mt-4 min-h-72">
          {onglet === 'Base' ? BASES.map(({ titre, cle, choix }) => (
            <fieldset key={cle} className="mb-6">
              <legend className="mb-2 font-semibold">{titre}</legend>
              <div className="flex flex-wrap gap-2">
                {[...choix, { id: undefined, mot: 'sans' }].map(({ id, mot }) => (
                  <button key={mot} type="button" aria-pressed={recette[cle] === id} onClick={() => setRecette({ ...recette, [cle]: id })}
                    className="min-h-12 rounded-full border border-border bg-card px-5 aria-pressed:border-cerise aria-pressed:bg-cerise aria-pressed:text-creme">{mot}</button>
                ))}
              </div>
            </fieldset>
          )) : (
            <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-3">
              {GARNITURES.filter(g => g.groupe === onglet).map(({ id, nom }) => {
                const mise = recette.garnitures.includes(id)
                return (
                  <li key={id}>
                    <button type="button" aria-pressed={mise} onClick={() => basculer(id)}
                      className="group relative flex h-full w-full flex-col items-center rounded-3xl border-2 border-transparent bg-card px-2 pb-3 pt-1 text-sm font-semibold leading-tight shadow-[0_4px_16px_rgb(53_18_26/.08)] transition-transform active:scale-95 aria-pressed:border-tomate">
                      <img src={PORTIONS[id]} alt="" loading="lazy" className="aspect-[5/4] w-full object-contain transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />
                      {nom}
                      <span className="mt-0.5 font-normal tabular-nums text-muted-foreground">{mise ? 'ajouté' : surcout(id)}</span>
                      <span aria-hidden className={`absolute right-2 top-2 grid size-6 place-items-center rounded-full ${mise ? 'bg-tomate text-white' : 'bg-muted'}`}>{mise ? <Check className="size-4" /> : <Plus className="size-4" />}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6">
          <button type="button" onClick={hasard} className="inline-flex min-h-11 items-center gap-2 font-semibold text-cerise underline-offset-4 hover:underline"><Dices aria-hidden className="size-5" />Surprenez-moi</button>
          <button type="button" onClick={() => setRecette({ garnitures: [] })} className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><RotateCcw aria-hidden className="size-4" />Repartir de la pâte</button>
        </div>
        <button type="button" onClick={commander} disabled={etape === 'emballer'} className="bouton-plein sticky bottom-20 z-10 mt-3 w-full bg-tomate text-lg tabular-nums hover:bg-[#ad3216] disabled:opacity-60 md:static">Ajouter pour {francs(prix)} F</button>
        {!connue && <p className="mt-3 text-sm text-muted-foreground">Prix estimé d'après les pizzas de la carte. Le restaurant vous le confirme sur WhatsApp.</p>}
      </div>
    </div>
  )
}
