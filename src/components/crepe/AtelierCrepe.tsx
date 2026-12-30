import { RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { Scene } from '@/components/atelier/Scene'
import { Suite, type Etape } from '@/components/atelier/Suite'
import { Tuile } from '@/components/atelier/Tuile'
import { COTES, CREPES, GARNITURES, TAILLES, TARTINADES, type Cote, type Garniture, type Recette, type Taille } from '@/constants/crepes'
import { useCommande } from '@/contexts/commande'
import { useSelection } from '@/hooks/useSelection'
import { decrire, photographier, prixDe, reconnaitre } from '@/utils/crepe'
import { francs, intitule } from '@/utils/format'
import type { Selection } from '@/utils/personnaliser'
import { CrepeVue } from './CrepeVue'
import { PORTIONS } from './portions'

const DEPART: Record<Cote, Recette> = { sucre: CREPES[1].recette, sale: CREPES[5].recette }

/** Le client garnit sa crêpe, puis la voit s'enrouler et partir dans sa boîte. */
export function AtelierCrepe({ selection }: { selection?: Selection }) {
  const { ajouter } = useCommande()
  const scene = useRef<HTMLDivElement>(null)
  const [cote, setCote] = useState<Cote>('sucre')
  const [recette, setRecette] = useState(DEPART.sucre)
  const [taille, setTaille] = useState<Taille>('grande')
  const [etape, setEtape] = useState<Etape>('composer')
  const connue = reconnaitre(recette, taille), prix = prixDe(recette, taille), nom = connue?.nom ?? 'Votre crêpe', compose = etape === 'composer'

  const modifier = (r: Recette) => { setRecette(r); setEtape('composer') }
  const changerCote = (c: Cote) => { setCote(c); modifier(DEPART[c]) }
  useSelection(selection, plat => {
    const r = CREPES.find(c => c.nom === plat)!.recette
    setCote(TARTINADES.find(t => t.id === r.tartinade)!.cote)
    setTaille('grande')
    modifier(r)
  })
  const basculer = (id: Garniture) => modifier({ ...recette, garnitures: recette.garnitures.includes(id) ? recette.garnitures.filter(g => g !== id) : [...recette.garnitures, id] })
  const commander = () => {
    ajouter(connue ? intitule(connue.nom, connue.suppose ? undefined : taille) : `${intitule('Crêpe composée', taille)} : ${decrire(recette) || 'nature'}, prix estimé à confirmer`, prix, photographier(recette))
    setEtape('emballer')
    requestAnimationFrame(() => scene.current?.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' }))
  }

  const carte = (id: string, titre: string, detail: string, choisie: boolean, choisir: () => void) => <Tuile key={id} image={PORTIONS[id]} nom={titre} detail={detail} choisie={choisie} onClick={choisir} />

  return (
    <section aria-labelledby="atelier-crepe" className="mb-14 print:hidden">
      <h2 id="atelier-crepe" className="text-3xl md:text-4xl">Composez votre crêpe</h2>
      <div className="mt-5 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
        <Scene ref={scene} etape={etape} fond="var(--color-dragee-clair)" titre={etape === 'prete' ? 'Votre crêpe est emballée' : nom} prix={prix}
          texte={etape === 'prete' ? 'Elle est dans votre commande.' : decrire(recette) || 'Une crêpe nature. Choisissez de quoi la garnir.'}
          vue={<div className="mx-auto max-w-[36rem] transition-transform duration-700 ease-out motion-reduce:transition-none" style={{ transform: `${compose ? 'translateY(-3%) scale(1.18)' : ''} scale(${taille === 'grande' ? 1 : 0.86})` }}>
            <CrepeVue recette={recette} emballer={!compose} onFin={() => setEtape('prete')} />
          </div>}>
          {compose && TAILLES.map(t => (
            <button key={t} type="button" aria-pressed={t === taille} onClick={() => setTaille(t)}
              className="min-h-12 rounded-full bg-card px-3 font-semibold sm:px-5 first-letter:uppercase aria-pressed:bg-encre aria-pressed:text-creme">{t}</button>
          ))}
          <Suite etape={etape} encore="Une autre crêpe" setEtape={setEtape} />
        </Scene>

        <div>
          <div role="group" aria-label="Type de crêpe" className="grid grid-cols-2 rounded-full bg-muted p-1">
            {COTES.map(c => (
              <button key={c.id} type="button" aria-pressed={c.id === cote} onClick={() => changerCote(c.id)}
                className="min-h-12 rounded-full font-semibold aria-pressed:bg-card aria-pressed:text-cerise aria-pressed:shadow-[0_2px_10px_rgb(53_18_26/.14)]">{c.nom}</button>
            ))}
          </div>
          <h3 className="mb-2 mt-6 font-sans font-semibold">{cote === 'sucre' ? 'On étale' : 'On fait fondre'}</h3>
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {TARTINADES.filter(t => t.cote === cote).map(({ id, nom: titre }) => {
              const choisie = recette.tartinade === id
              return carte(id, titre, choisie ? 'choisi' : `${francs(prixDe({ tartinade: id, garnitures: [] }, taille))} F`, choisie, () => modifier({ ...recette, tartinade: choisie ? undefined : id }))
            })}
          </ul>
          <h3 className="mb-2 mt-6 font-sans font-semibold">On ajoute</h3>
          <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {GARNITURES.filter(g => g.cote === cote).map(({ id, nom: titre, supplement }) => {
              const mise = recette.garnitures.includes(id)
              return carte(id, titre, mise ? 'ajouté' : `+ ${francs(supplement)} F`, mise, () => basculer(id))
            })}
          </ul>
          <button type="button" onClick={() => modifier({ garnitures: [] })} className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><RotateCcw aria-hidden className="size-4" />Repartir de la crêpe nature</button>
          <button type="button" onClick={commander} disabled={etape === 'emballer'} className="bouton-plein sticky bottom-20 z-10 mt-3 w-full bg-tomate text-lg tabular-nums hover:bg-[#ad3216] disabled:opacity-60 md:static">Ajouter pour {francs(prix)} F</button>
          {connue?.suppose && <p className="mt-3 text-sm text-muted-foreground">La carte ne détaille pas ce plat : voici une composition habituelle, que le restaurant vous confirme sur WhatsApp.</p>}
          {!connue && <p className="mt-3 text-sm text-muted-foreground">Prix estimé d'après les crêpes de la carte. Le restaurant vous le confirme sur WhatsApp.</p>}
        </div>
      </div>
    </section>
  )
}
