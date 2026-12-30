import { useCallback, useEffect, useRef, useState } from 'react'
import { Scene } from '@/components/atelier/Scene'
import { Suite, type Etape } from '@/components/atelier/Suite'
import { Tuile } from '@/components/atelier/Tuile'
import { AJOUTS, DEPART, DESSUS, MILKSHAKES, decrireMilkshake, estSpecial, MAX_PARFUMS, nomMilkshake, PARFUMS, prixMilkshake, type Ajout, type Dessus, type Milkshake, type Parfum } from '@/constants/milkshakes'
import { useCommande } from '@/contexts/commande'
import { useSelection } from '@/hooks/useSelection'
import { francs } from '@/utils/format'
import { emporterMilkshake } from '@/utils/emporter'
import { image } from '@/utils/liquide'
import { imageBoule, imagePortion, melange, photographierMilkshake } from '@/utils/milkshake'
import type { Selection } from '@/utils/personnaliser'
import { EmporterVue } from './EmporterVue'
import { MilkshakeVue } from './MilkshakeVue'

const INGREDIENTS: Record<Ajout, string> = { banane: imagePortion('banane'), fraises: imagePortion('fraise'), nutella: image('dose'), lotus: image('biscuits') }
const VIGNETTES: Record<Dessus, string> = { chantilly: image('creme-09'), 'coulis-chocolat': image('sauce-chocolat'), 'coulis-caramel': image('sauce-caramel'), 'coulis-fraise': image('sauce-fraise'), vermicelles: image('vermicelles'), miettes: image('miettes'), cerise: image('cerise') }
/** Ce qui ne tient que sur la chantilly. */
const SUR_CREME: Dessus[] = ['vermicelles', 'miettes', 'cerise']
const estCoulis = (d: Dessus) => d.startsWith('coulis-')

/** Le temps d'admirer le verre et de lire ce qu'il contient, avant l'emballage (ms). */
const PAUSE = 2200

/** Le client remplit le blender, voit son milkshake mixé, versé et garni, puis emballé. */
export function AtelierMilkshake({ selection }: { selection?: Selection }) {
  const { ajouter } = useCommande()
  const scene = useRef<HTMLDivElement>(null)
  const [milkshake, setMilkshake] = useState(DEPART)
  const [etape, setEtape] = useState<Etape>('composer')
  const [phase, setPhase] = useState<'mixer' | 'servi' | 'emporter'>('mixer')
  const { parfums, ajouts, dessus } = milkshake, prix = prixMilkshake(milkshake), details = decrireMilkshake(milkshake), nom = nomMilkshake(milkshake)
  const teinte = melange(milkshake).couleur.join(' ')

  const emporter = useCallback(() => emporterMilkshake(milkshake), [milkshake])
  useEffect(() => {
    if (etape !== 'emballer' || phase !== 'servi') return
    const attente = setTimeout(() => setPhase('emporter'), PAUSE)
    return () => clearTimeout(attente)
  }, [etape, phase])

  const modifier = (m: Partial<Milkshake>) => { setMilkshake({ ...milkshake, ...m }); setEtape('composer') }
  useSelection(selection, plat => modifier(MILKSHAKES[plat]))
  const choisirParfum = (id: Parfum) => modifier({ parfums: !parfums.includes(id) ? [...parfums, id].slice(-MAX_PARFUMS) : parfums.length > 1 ? parfums.filter(p => p !== id) : parfums })
  const choisirAjout = (id: Ajout) => modifier({ ajouts: ajouts.includes(id) ? ajouts.filter(a => a !== id) : [...ajouts, id] })
  const choisirDessus = (id: Dessus) => {
    if (dessus.includes(id)) return modifier({ dessus: dessus.filter(d => d !== id && !(id === 'chantilly' && SUR_CREME.includes(d))) })
    const reste = estCoulis(id) ? dessus.filter(d => !estCoulis(d)) : dessus
    modifier({ dessus: [...new Set<Dessus>([...reste, ...(SUR_CREME.includes(id) ? ['chantilly' as const] : []), id])] })
  }
  const supplement = (m: Milkshake) => { const ecart = prixMilkshake(m) - prix; return ecart ? `+ ${francs(ecart)} F` : 'compris' }
  const commander = () => {
    ajouter(`${nom} : ${details}${estSpecial(milkshake) ? ', prix estimé à confirmer' : ''}`, prix, photographierMilkshake(milkshake))
    setPhase('mixer')
    setEtape('emballer')
    requestAnimationFrame(() => scene.current?.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' }))
  }

  const groupe = (titre: string, tuiles: React.ReactNode) => <div className="mb-6"><h3 className="mb-2 font-sans font-semibold">{titre}</h3><ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">{tuiles}</ul></div>

  return (
    <section aria-labelledby="atelier-milkshake" className="mb-14 print:hidden">
      <h2 id="atelier-milkshake" className="scroll-mt-14 md:scroll-mt-16 text-3xl md:text-4xl">Mixez votre milkshake</h2>
      <div className="mt-5 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
        <Scene ref={scene} etape={etape} fond={`color-mix(in oklab, rgb(${teinte}) 32%, #fff6ea)`} titre={etape === 'prete' ? 'Votre milkshake est prêt' : nom} prix={prix} texte={etape === 'prete' ? 'Emballé et ajouté à votre commande.' : details}
          vue={<div className="mx-auto w-full max-w-[33rem]">{etape === 'prete' || (etape === 'emballer' && phase === 'emporter')
            ? <EmporterVue preparer={emporter} fini={etape === 'prete'} onFin={() => setEtape('prete')} />
            : <MilkshakeVue milkshake={milkshake} preparer={etape === 'emballer'} servi={etape === 'emballer' && phase === 'servi'} onFin={() => setPhase('servi')} />}</div>}>
          <Suite etape={etape} encore="Un autre milkshake" setEtape={e => setEtape(etape === 'emballer' ? 'prete' : e)} />
        </Scene>
        <div>
          {groupe('Un ou deux parfums', PARFUMS.map(({ id, nom: n }) => <Tuile key={id} image={imageBoule(id)} nom={n} detail={parfums.includes(id) ? 'dans le bol' : 'une boule'} choisie={parfums.includes(id)} onClick={() => choisirParfum(id)} />))}
          {groupe('On mixe avec', AJOUTS.map(({ id, nom: n }) => <Tuile key={id} image={INGREDIENTS[id]} nom={n} detail={ajouts.includes(id) ? 'dans le bol' : supplement({ ...milkshake, ajouts: [...ajouts, id] })} choisie={ajouts.includes(id)} onClick={() => choisirAjout(id)} />))}
          {groupe('Par-dessus', DESSUS.map(({ id, nom: n }) => <Tuile key={id} image={VIGNETTES[id]} nom={n} detail={dessus.includes(id) ? 'ajouté' : supplement({ ...milkshake, dessus: [...dessus, id] })} choisie={dessus.includes(id)} onClick={() => choisirDessus(id)} />))}
          <button type="button" onClick={commander} disabled={etape === 'emballer'} className="bouton-plein sticky bottom-20 z-10 mt-1 w-full bg-tomate text-lg tabular-nums hover:bg-[#ad3216] disabled:opacity-60 md:static">Mixer et ajouter pour {francs(prix)} F</button>
          {estSpecial(milkshake) && <p className="mt-3 text-sm text-muted-foreground">Prix du milkshake spécial de la carte. Le restaurant vous le confirme sur WhatsApp.</p>}
        </div>
      </div>
    </section>
  )
}
