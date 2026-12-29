import { useState } from 'react'
import { Compteur } from '@/components/common/Compteur'
import { COUVERTS_MAX, MENTION_DEMO, NOM } from '@/constants/infos'
import { aujourdhui, jourLisible } from '@/utils/format'
import { ouvrirWhatsApp } from '@/utils/whatsapp'
import { TableDressee } from './TableDressee'

const HEURES = Array.from({ length: 31 }, (_, i) => `${8 + Math.floor(i / 2)}h${i % 2 ? '30' : ''}`)

export function Reservation() {
  const [couverts, setCouverts] = useState(2)

  const envoyer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { nom, jour, heure, precision } = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    ouvrirWhatsApp([
      `Bonjour ${NOM}, je voudrais réserver une table pour ${couverts} personne${couverts > 1 ? 's' : ''}, le ${jourLisible(jour)} à ${heure}.`,
      `Au nom de ${nom}.`, precision.trim(),
    ].filter(Boolean).join('\n'))
  }

  return (
    <section id="reserver" className="feston bg-dragee-clair [--bord:var(--color-creme)]">
      <div className="mx-auto max-w-7xl gap-12 px-5 md:grid md:grid-cols-[1.15fr_1fr] md:px-10 lg:gap-16">
        <TableDressee couverts={couverts} onCouverts={setCouverts} />
        <div id="demande" className="scroll-mt-24 md:sticky md:top-0 md:flex md:min-h-svh md:items-center md:self-start md:py-24">
          <form onSubmit={envoyer} className="grid w-full gap-5 rounded-3xl bg-creme p-5 font-semibold sm:grid-cols-2 md:p-9 [&_.champ]:mt-2 [&_.champ]:font-normal">
            <label className="sm:col-span-2">Votre nom<input name="nom" required autoComplete="name" className="champ" /></label>
            <label>Jour<input type="date" name="jour" required min={aujourdhui()} className="champ" /></label>
            <label>Heure<select name="heure" defaultValue="19h" className="champ">{HEURES.map(h => <option key={h}>{h}</option>)}</select></label>
            <div className="flex items-center justify-between sm:col-span-2"><span>Nombre de personnes</span><Compteur valeur={couverts} libelle="personnes" min={1} max={COUVERTS_MAX} onChange={setCouverts} /></div>
            <label className="sm:col-span-2">Une précision ? (facultatif)<textarea name="precision" rows={2} placeholder="En terrasse, avec une chaise bébé" className="champ" /></label>
            <button className="bouton-plein sm:col-span-2">Réserver sur WhatsApp</button>
          </form>
        </div>
      </div>
      <dl className="mx-auto grid max-w-7xl gap-6 px-5 pb-20 pt-12 text-lg md:grid-cols-3 md:px-10 md:pb-24">
        <div><dt className="font-semibold">Ouvert tous les jours</dt><dd>de 8h à minuit</dd></div>
        <div><dt className="font-semibold">Au cœur de Yamoussoukro</dt><dd>salle climatisée et terrasse</dd></div>
        <div><dt className="font-semibold">Bon à savoir</dt><dd>{MENTION_DEMO}</dd></div>
      </dl>
    </section>
  )
}
