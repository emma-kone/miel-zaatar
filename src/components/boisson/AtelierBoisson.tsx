import { useCallback, useRef, useState } from 'react'
import { Scene } from '@/components/atelier/Scene'
import { Suite, type Etape } from '@/components/atelier/Suite'
import { PhotoPlat } from '@/components/carte/PhotoPlat'
import { SERVICES } from '@/constants/boissons'
import { CARTE } from '@/constants/carte'
import { useCommande } from '@/contexts/commande'
import { useSelection } from '@/hooks/useSelection'
import { francs, intitule } from '@/utils/format'
import { emporterBoisson } from '@/utils/emporter'
import type { Selection } from '@/utils/personnaliser'
import { photographierBoisson } from '@/utils/service'
import { EmporterVue } from './EmporterVue'
import { ServiceVue } from './ServiceVue'

/** Le client choisit une boisson de la rubrique et la voit servie ; commandée, elle part dans son gobelet, sa canette ou sa bouteille. */
export function AtelierBoisson({ rubrique, selection }: { rubrique: string; selection?: Selection }) {
  const { ajouter } = useCommande()
  const { titre, fond, services } = SERVICES[rubrique]
  const plats = CARTE.find(r => r.id === rubrique)!.plats
  const scene = useRef<HTMLDivElement>(null)
  const [{ rang, variante }, setChoix] = useState({ rang: 0, variante: 0 })
  const [etape, setEtape] = useState<Etape>('composer')
  const { plat, variantes } = services[rang], { nom, boisson } = variantes[variante], prix = plats.find(p => p.nom === plat)!.prix[0].prix

  const emporter = useCallback(() => emporterBoisson(boisson), [boisson])

  const choisir = (r: number, v = 0) => { setChoix({ rang: r, variante: v }); setEtape('composer') }
  useSelection(selection, nomPlat => choisir(services.findIndex(s => s.plat === nomPlat)))
  const commander = () => {
    ajouter(intitule(plat, nom), prix, photographierBoisson(boisson))
    setEtape('emballer')
    requestAnimationFrame(() => scene.current?.scrollIntoView({ block: innerWidth < 1024 ? 'start' : 'nearest' }))
  }

  return (
    <section aria-labelledby="atelier-boisson" className="mb-14 print:hidden">
      <h2 id="atelier-boisson" className="text-3xl md:text-4xl">{titre}</h2>
      <div className="mt-5 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
        <Scene ref={scene} etape={etape} fond={fond} titre={nom ?? plat} prix={prix} texte={etape === 'prete' ? 'Prête à partir, ajoutée à votre commande.' : nom ? plat : ''}
          vue={<div className="mx-auto w-full max-w-[31rem]">{etape === 'composer' ? <ServiceVue boisson={boisson} /> : <EmporterVue preparer={emporter} fini={etape === 'prete'} onFin={() => setEtape('prete')} />}</div>}>
          <Suite etape={etape} encore="Une autre boisson" setEtape={e => setEtape(etape === 'emballer' ? 'prete' : e)} />
        </Scene>
        <div>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {services.map((s, r) => {
              const { photo, prix: [{ prix: montant }] } = plats.find(p => p.nom === s.plat)!, choisi = r === rang
              return (
                <li key={s.plat} className={`rounded-3xl border-2 bg-card shadow-[0_4px_16px_rgb(53_18_26/.08)] ${choisi ? 'border-tomate' : 'border-transparent'} ${choisi && s.variantes[0].nom ? 'sm:col-span-full' : ''}`}>
                  <button type="button" aria-pressed={choisi} onClick={() => choisir(r)} className="flex min-h-18 w-full items-center gap-3 rounded-3xl p-2.5 pr-4 text-left">
                    <PhotoPlat nom={photo} className="size-14 shrink-0" />
                    <span className="flex-1 font-semibold leading-tight">{s.plat}</span>
                    <span className="shrink-0 tabular-nums">{francs(montant)} F</span>
                  </button>
                  {choisi && s.variantes[0].nom && (
                    <div role="group" aria-label={`Choix : ${s.plat}`} className="flex flex-wrap gap-1.5 px-3 pb-3">
                      {s.variantes.map((v, i) => <button key={v.nom} type="button" aria-pressed={i === variante} onClick={() => choisir(r, i)} className="min-h-11 rounded-full bg-muted px-4 font-semibold aria-pressed:bg-encre aria-pressed:text-creme">{v.nom}</button>)}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
          <button type="button" onClick={commander} disabled={etape === 'emballer'} className="bouton-plein sticky bottom-20 z-10 mt-5 w-full bg-tomate text-lg tabular-nums hover:bg-[#ad3216] disabled:opacity-60 md:static">Ajouter pour {francs(prix)} F</button>
        </div>
      </div>
    </section>
  )
}
