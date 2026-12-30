import { Printer, Search } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { LignePlat } from '@/components/carte/LignePlat'
import { TuileRubrique } from '@/components/carte/TuileRubrique'
import { CARTE, type Rubrique, type Univers } from '@/constants/carte'
import { normaliser } from '@/utils/format'
import { lienAtelier } from '@/utils/personnaliser'

const UNIVERS: [Univers, string][] = [['sale', 'Salé'], ['sucre', 'Sucré'], ['boisson', 'Boissons']]
const FILTRES: [Univers | '', string][] = [['', 'Tout'], ...UNIVERS]

/** Le sommaire : une tuile par rubrique, chacune mène à sa page. La recherche, elle, fouille toute la carte. */
export function Carte() {
  const [params, setParams] = useSearchParams()
  const [recherche, setRecherche] = useState('')
  const univers = params.get('univers') ?? ''
  const mots = normaliser(useDeferredValue(recherche)).split(/\s+/).filter(Boolean)

  const rubriques = CARTE.filter(r => !univers || r.univers === univers)
  const resultats = mots.length ? rubriques
    .map(r => ({ ...r, plats: r.plats.filter(p => { const t = normaliser(`${r.titre} ${p.nom} ${p.detail ?? ''}`); return mots.every(m => t.includes(m)) }) }))
    .filter(r => r.plats.length) : []
  const trouves = resultats.reduce((n, r) => n + r.plats.length, 0)

  return (
    <div id="contenu" className="mx-auto max-w-7xl px-5 pb-24 pt-28 md:px-10 md:pt-36 print:p-0">
      <h1 className="text-6xl leading-none text-cerise md:text-8xl">La carte</h1>
      <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
        <label className="relative w-full md:w-96">
          <span className="sr-only">Chercher un plat</span>
          <Search aria-hidden className="absolute left-4 top-3.5 size-5 text-muted-foreground" />
          <input type="search" value={recherche} onChange={e => setRecherche(e.target.value)} placeholder="Chercher un plat" className="champ rounded-full pl-12" />
        </label>
        <div role="group" aria-label="Filtrer la carte" className="flex flex-wrap gap-2">
          {FILTRES.map(([id, nom]) => (
            <button key={nom} type="button" aria-pressed={univers === id} onClick={() => setParams(id ? { univers: id } : {}, { replace: true, preventScrollReset: true })}
              className="min-h-12 rounded-full border border-border bg-card px-5 font-semibold aria-pressed:border-persil aria-pressed:bg-persil aria-pressed:text-creme">{nom}</button>
          ))}
        </div>
        <button type="button" onClick={() => window.print()} className="inline-flex min-h-12 items-center gap-2 px-3 font-semibold underline-offset-4 hover:underline md:ml-auto"><Printer aria-hidden className="size-5" />Imprimer ou enregistrer en PDF</button>
      </div>
      <p aria-live="polite" className="mt-4 text-muted-foreground print:hidden">
        {!mots.length ? `${rubriques.length} rubriques` : trouves ? `${trouves} choix` : 'Aucun plat ne correspond. Essayez un autre mot, ou appelez-nous.'}
      </p>

      {mots.length > 0
        ? <Listes rubriques={resultats} />
        : (
          <>
            <div className="print:hidden">
              {UNIVERS.filter(([id]) => !univers || univers === id).map(([id, nom]) => (
                <section key={id} aria-labelledby={`u-${id}`} className="mt-10">
                  <h2 id={`u-${id}`} className="text-3xl md:text-4xl">{nom}</h2>
                  <ul className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">{CARTE.filter(r => r.univers === id).map(r => <TuileRubrique key={r.id} {...r} />)}</ul>
                </section>
              ))}
            </div>
            <div className="hidden print:block"><Listes rubriques={rubriques} /></div>
          </>
        )}
    </div>
  )
}

/** Les plats regroupés par rubrique : résultats de recherche et version imprimée. */
const Listes = ({ rubriques }: { rubriques: Rubrique[] }) => rubriques.map(({ id, titre, plats }) => (
  <section key={id} aria-labelledby={`t-${id}`} className="pt-8 print:pt-3">
    <h2 id={`t-${id}`} className="text-3xl text-cerise md:text-4xl"><Link to={`/carte/${id}`} className="underline-offset-8 hover:underline">{titre}</Link></h2>
    <ul className="mt-3 grid gap-x-12 lg:grid-cols-2 print:mt-1 print:grid-cols-2">{plats.map(p => <LignePlat key={p.nom} {...p} atelier={lienAtelier(id, p.nom)} />)}</ul>
  </section>
))
