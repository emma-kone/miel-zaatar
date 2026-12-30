import { RotateCcw } from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import { Emballage } from '@/components/emballage/Emballage'
import type { Atelier, Groupe, Recette } from '@/constants/ateliers'
import { useCommande } from '@/contexts/commande'
import { useSelection } from '@/hooks/useSelection'
import { decrire, nomConnu, photographier, portion, prixDe, recetteDe, reconnaitre } from '@/utils/atelier'
import { francs } from '@/utils/format'
import type { Selection } from '@/utils/personnaliser'
import { vignette } from '@/utils/vignette'
import { PileVue } from './PileVue'
import { Scene } from './Scene'
import { Suite, type Etape } from './Suite'
import { Tuile } from './Tuile'

const MAX_BOULES = 3

/** Burger, chawarma, salade, gaufre, manakish ou glace : on compose, on commande, et le produit part dans son emballage. */
export function AtelierPile({ atelier, selection }: { atelier: Atelier; selection?: Selection }) {
  const { ajouter } = useCommande()
  const scene = useRef<HTMLDivElement>(null)
  const [recette, setRecette] = useState(atelier.depart)
  const [etape, setEtape] = useState<Etape>('composer')
  const produit = useCallback(() => photographier(atelier, recette, true), [atelier, recette])
  const connue = reconnaitre(atelier, recette), prix = prixDe(atelier, recette), details = decrire(atelier, recette), boules = atelier.groupes[0].mode === 'boules'

  const avec = ({ mode, choix }: Groupe, id: string) => mode === 'boules' ? [...recette, id].slice(-MAX_BOULES) // la coupe est pleine : la plus ancienne boule laisse sa place
    : mode === 'un' ? [...recette.filter(x => !choix.some(c => c.id === x)), id]
      : recette.includes(id) ? recette.filter(x => x !== id) : [...recette, id]
  const modifier = (r: Recette) => { setRecette(r); setEtape('composer') }
  useSelection(selection, plat => modifier(recetteDe(atelier, plat)!))
  const choisir = (groupe: Groupe, id: string) => modifier(avec(groupe, id))
  const recommencer = () => modifier(atelier.groupes.flatMap(g => g.mode === 'un' ? recette.filter(id => g.choix.some(c => c.id === id)) : []))
  const detail = (groupe: Groupe, id: string) => {
    if (groupe.mode === 'boules') return recette.includes(id) ? 'dans la coupe' : 'une boule'
    if (recette.includes(id)) return groupe.mode === 'un' ? 'choisi' : 'ajouté'
    const ecart = prixDe(atelier, avec(groupe, id)) - prix
    return ecart ? `${ecart > 0 ? '+' : '−'} ${francs(Math.abs(ecart))} F` : groupe.mode === 'un' ? 'même prix' : 'compris'
  }
  const commander = () => {
    ajouter(connue ? nomConnu(connue) : atelier.libelle(recette, details), prix, photographier(atelier, recette).then(p => vignette(p.toile)))
    setEtape('emballer')
    requestAnimationFrame(() => scene.current?.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' }))
  }

  return (
    <section aria-labelledby="atelier" className="mb-14 print:hidden">
      <h2 id="atelier" className="text-3xl md:text-4xl">{atelier.titre}</h2>
      <div className="mt-5 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
        <Scene ref={scene} etape={etape} fond={atelier.fond} titre={etape === 'prete' ? atelier.emballe : connue?.nom ?? atelier.nom} prix={prix}
          texte={etape === 'prete' ? 'Ajouté à votre commande.' : details || 'Choisissez de quoi la garnir.'}
          vue={<div className="mx-auto w-full max-w-[29rem]">
            {atelier.boite && etape !== 'composer'
              ? <Emballage boite={atelier.boite(recette)} produit={produit} onFin={() => setEtape('prete')} />
              : <PileVue atelier={atelier} recette={recette} ferme={etape !== 'composer'} onFerme={() => setEtape('prete')} />}
          </div>}>
          <Suite etape={etape} encore={atelier.encore} setEtape={setEtape} />
        </Scene>

        <div>
          {atelier.groupes.map(groupe => (
            <div key={groupe.titre} className="mb-6">
              <h3 className="mb-2 font-sans font-semibold">{groupe.titre}</h3>
              <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {groupe.choix.map(({ id, nom }) => (
                  <Tuile key={id} image={portion(atelier, id)} nom={nom} detail={detail(groupe, id)} choisie={recette.includes(id)}
                    nombre={boules ? recette.filter(x => x === id).length : undefined} onClick={() => choisir(groupe, id)} />
                ))}
              </ul>
            </div>
          ))}
          <button type="button" onClick={recommencer} className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline"><RotateCcw aria-hidden className="size-4" />Recommencer</button>
          <button type="button" onClick={commander} disabled={etape === 'emballer' || !recette.length} className="bouton-plein sticky bottom-20 z-10 mt-3 w-full bg-tomate text-lg tabular-nums hover:bg-[#ad3216] disabled:opacity-60 md:static">{recette.length ? `Ajouter pour ${francs(prix)} F` : boules ? 'Choisissez un parfum' : 'Choisissez une garniture'}</button>
          {connue?.suppose && <p className="mt-3 text-sm text-muted-foreground">La carte ne détaille pas ce plat : voici une composition habituelle, que le restaurant vous confirme sur WhatsApp.</p>}
          {!connue && !boules && <p className="mt-3 text-sm text-muted-foreground">Prix estimé d'après la carte. Le restaurant vous le confirme sur WhatsApp.</p>}
        </div>
      </div>
    </section>
  )
}
