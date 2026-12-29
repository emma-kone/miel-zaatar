import { useState } from 'react'
import { Link } from 'react-router'
import brochettes from '@/assets/photos/brochettes.webp'
import { tarifLivraison, ZONES } from '@/constants/infos'
import { francs } from '@/utils/format'

export function Livraison() {
  const [quartier, setQuartier] = useState('')
  const tarif = tarifLivraison(quartier)
  return (
    <section id="livraison" className="feston [--bord:var(--color-dragee)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-[1fr_1.3fr] md:gap-16 md:px-10 md:py-28">
      <img src={brochettes} alt="Brochettes grillées sur des frites, tomates et oignons" loading="lazy" className="derive h-72 w-full rounded-3xl object-cover md:h-full md:max-h-[50rem]" />
      <div className="self-center">
        <h2 className="text-5xl leading-none text-persil-vif md:text-7xl">Chez vous, ou à table</h2>
        <p className="mt-6 max-w-xl text-lg">Livraison tous les jours de 8h à 22h. Touchez votre quartier pour voir le tarif.</p>
        <div className="mt-8 space-y-6">
          {ZONES.map(z => (
            <div key={z.tarif}>
              <h3 className="text-2xl">{francs(z.tarif)} F</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {z.quartiers.map(q => (
                  <button key={q} type="button" aria-pressed={q === quartier} onClick={() => setQuartier(q)}
                    className="min-h-11 rounded-full border border-border bg-card px-4 transition-colors aria-pressed:border-persil aria-pressed:bg-persil aria-pressed:text-creme">{q}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div aria-live="polite" className={`mt-8 flex min-h-24 items-center justify-between gap-6 rounded-3xl px-6 py-5 text-lg transition-colors duration-300 ${tarif ? 'bg-persil text-creme' : 'bg-muted'}`}>
          {tarif
            ? <><p>Livraison à {quartier}<br />à ajouter à votre commande</p><strong className="shrink-0 font-titre text-4xl font-normal md:text-5xl">{francs(tarif)} F</strong></>
            : <p>Vous habitez ailleurs ? Indiquez-le dans votre commande, le tarif vous sera confirmé.</p>}
        </div>
        <div className="mt-8 text-lg">
          <p>Sur place : salle climatisée, terrasse, cuisine halal. Ouvert tous les jours de 8h à minuit.</p>
          <Link to="/#reserver" className="bouton-plein mt-5">Réserver une table</Link>
        </div>
      </div>
      </div>
    </section>
  )
}
