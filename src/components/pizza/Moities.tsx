import { ChevronDown, ChevronUp } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Suite, type Etape } from '@/components/atelier/Suite'
import { Emballage } from '@/components/emballage/Emballage'
import { PIZZAS, TAILLES, type Taille } from '@/constants/pizzas'
import { useCommande } from '@/contexts/commande'
import { francs, intitule } from '@/utils/format'
import { photographier, prixDe } from '@/utils/pizza'
import { vignette } from '@/utils/vignette'
import { ChoixTaille } from './ChoixTaille'
import { PizzaVue } from './PizzaVue'

const COTES = [{ nom: 'gauche', coupe: 'inset(0 50% 0 0)' }, { nom: 'droite', coupe: 'inset(0 0 0 50%)' }] as const
const ECHELLE = 0.9, REUNION = 550
const pizzaA = (rang: number) => PIZZAS[((rang % PIZZAS.length) + PIZZAS.length) % PIZZAS.length]

/** Deux moitiés indépendantes que l'on fait défiler de haut en bas, puis que l'on réunit. */
export function Moities({ taille, setTaille }: { taille: Taille; setTaille: (t: Taille) => void }) {
  const { ajouter } = useCommande()
  const [rangs, setRangs] = useState([2, 3])
  const [reunies, setReunies] = useState(false)
  const [etape, setEtape] = useState<Etape>('composer')
  const depart = useRef(0)
  const scene = useRef<HTMLDivElement>(null)
  // les moitiés se rejoignent d'abord, la boîte arrive ensuite
  useEffect(() => {
    if (!reunies) return
    const attente = setTimeout(() => setEtape('emballer'), REUNION)
    return () => clearTimeout(attente)
  }, [reunies])
  const produit = useCallback(() => photographier(rangs.map(r => pizzaA(r).recette), ECHELLE), [rangs])
  const pizzas = rangs.map(pizzaA), identiques = pizzas[0] === pizzas[1]
  const disponibles = TAILLES.filter(t => pizzas.every(p => prixDe(p, t)))
  const choisie = disponibles.includes(taille) ? taille : 'moyenne'
  const prix = Math.max(...pizzas.map(p => prixDe(p, choisie)!))

  const suivre = (e: Etape) => { setEtape(e); if (e === 'composer') setReunies(false) }
  const tourner = (cote: number, sens: number) => { suivre('composer'); setRangs(r => r.map((x, i) => (i === cote ? x + sens : x))) }
  const reunir = () => {
    setReunies(true)
    scene.current?.scrollIntoView({ block: 'nearest' })
    ajouter(identiques ? intitule(pizzas[0].nom, choisie) : `${intitule(`Pizza moitié ${pizzas[0].court}, moitié ${pizzas[1].court}`, choisie)}, prix à confirmer`, prix, produit().then(p => vignette(p.toile)))
  }

  return (
    <div className="mx-auto max-w-xl text-center">
      <p className="text-muted-foreground">Faites glisser chaque moitié vers le haut ou vers le bas.</p>
      <div aria-live="polite" className="mt-4 grid min-h-16 grid-cols-2 gap-4">
        {identiques
          ? <p className="col-span-2 font-titre text-3xl">{pizzas[0].nom}<span className="block font-sans text-base text-muted-foreground">recette entière de la carte</span></p>
          : pizzas.map((p, i) => <p key={i} className="font-semibold leading-tight first-letter:uppercase">{p.court}<span className="block font-normal tabular-nums text-muted-foreground">{francs(prixDe(p, choisie)!)} F</span></p>)}
      </div>

      <div ref={scene} className="relative mx-auto aspect-[1/1.3] scroll-mt-36 w-[min(100%,25rem)] overflow-hidden [mask-image:linear-gradient(transparent,#000_14%_86%,transparent)]">
        {etape !== 'composer' && <div className="absolute inset-x-0 top-1/2 aspect-square -translate-y-1/2"><Emballage boite="pizza" produit={produit} onFin={() => setEtape('prete')} /></div>}
        {etape === 'composer' && COTES.map(({ nom, coupe }, cote) => (
          <div key={nom} className="absolute inset-0 transition-transform duration-500 motion-reduce:transition-none" style={{ clipPath: coupe, transform: `translateX(${reunies || identiques ? 0 : cote ? 0.3 : -0.3}%)` }}>
            {[-1, 0, 1].map(d => {
              const rang = rangs[cote] + d
              return (
                <div key={rang} className="absolute inset-x-0 top-1/2 -mt-[50%] aspect-square transition-[transform,opacity] duration-500 ease-out motion-reduce:transition-none"
                  style={{ transform: `translateY(${d * 73}%) scale(${d ? 0.56 : ECHELLE})`, opacity: d ? 0.45 : 1 }}>
                  <PizzaVue recette={pizzaA(rang).recette} />
                </div>
              )
            })}
          </div>
        ))}
        {COTES.map(({ nom }, cote) => (
          <div key={nom} className={`absolute inset-y-[12%] w-1/2 cursor-grab touch-none active:cursor-grabbing ${cote ? 'right-0' : 'left-0'}`}
            onPointerDown={e => { depart.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerUp={e => { const dy = e.clientY - depart.current; if (Math.abs(dy) > 24) tourner(cote, dy < 0 ? 1 : -1) }} />
        ))}
      </div>

      <div className="relative z-10 -mt-8 flex justify-between px-2">
        {COTES.map(({ nom }, cote) => (
          <div key={nom} className="flex gap-1">
            <button type="button" aria-label={`Moitié ${nom} : pizza précédente`} onClick={() => tourner(cote, -1)} className="grid size-12 place-items-center rounded-full bg-muted hover:bg-dragee-clair"><ChevronUp aria-hidden /></button>
            <button type="button" aria-label={`Moitié ${nom} : pizza suivante`} onClick={() => tourner(cote, 1)} className="grid size-12 place-items-center rounded-full bg-muted hover:bg-dragee-clair"><ChevronDown aria-hidden /></button>
          </div>
        ))}
      </div>
      <div className="mt-10"><ChoixTaille taille={choisie} onChange={t => { suivre('composer'); setTaille(t) }} disponibles={disponibles} /></div>
      {etape === 'composer' ? <button type="button" onClick={reunir} disabled={reunies} className="bouton-plein mt-6 w-full max-w-md bg-tomate text-lg hover:bg-[#ad3216]">
        {identiques ? 'Ajouter la pizza' : 'Réunir les moitiés'}, {francs(prix)} F
      </button> : <div className="mt-6 flex min-h-12 flex-wrap items-center justify-center gap-2"><Suite etape={etape} encore="Une autre pizza" setEtape={suivre} /></div>}
      {!identiques && <p className="mt-3 text-sm text-muted-foreground">Prix indicatif : celui de la moitié la plus chère. Le restaurant confirme le moitié-moitié sur WhatsApp.</p>}
    </div>
  )
}
