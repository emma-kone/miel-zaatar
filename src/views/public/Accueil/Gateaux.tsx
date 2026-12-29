import { useEffect, useRef, useState } from 'react'
import gateau from '@/assets/gateau/a-personnaliser.webp'
import { Choix } from '@/components/common/Choix'
import { NOM } from '@/constants/infos'
import { aujourdhui, jourLisible } from '@/utils/format'
import { ecrireGlacage } from '@/utils/glacage'
import { ouvrirWhatsApp } from '@/utils/whatsapp'

const TYPES = ['Gâteau', 'Éclairs', 'Cookies et crème', 'Biscuits'] as const
const MODELES = ['Conseillez-moi', 'Personnalisé', 'Cœur fleuri', 'Roses lavande', 'Fruits rouges', 'Biscuits et chocolat', 'Coulis chocolat', 'Gâteau aux cookies']
const PERSONNES = ['6 à 8', '10 à 15', '20 et plus'] as const
const ECHELLES = { '6 à 8': 0.84, '10 à 15': 0.94, '20 et plus': 1.04 }

export function Gateaux() {
  const toile = useRef<HTMLCanvasElement>(null)
  const [type, setType] = useState<(typeof TYPES)[number]>('Gâteau')
  const [modele, setModele] = useState(MODELES[0])
  const [personnes, setPersonnes] = useState<(typeof PERSONNES)[number]>('10 à 15')
  const [mot, setMot] = useState('')
  const [date, setDate] = useState('')
  const estGateau = type === 'Gâteau'

  useEffect(() => {
    let perime = false
    void ecrireGlacage(toile.current!, mot.trim() || 'Votre message', () => perime)
    return () => { perime = true }
  }, [mot])

  const message = [
    `Bonjour ${NOM}, je voudrais commander : ${type.toLowerCase()}${estGateau ? (modele === MODELES[0] ? ', à choisir avec vos conseils' : ` « ${modele} »`) : ''}.`,
    `Pour ${personnes.startsWith('20') ? '20 personnes et plus' : `${personnes} personnes`}${date ? `, le ${jourLisible(date)}` : ''}.`,
    estGateau && mot.trim() && `À écrire dessus : « ${mot.trim()} »`,
    'Pouvez-vous me confirmer le prix et le délai ?',
  ].filter(Boolean).join('\n')

  return (
    <section id="gateaux" className="bg-dragee">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 md:grid-cols-2 md:gap-16 md:px-10 md:py-28">
        <div className="md:sticky md:top-28 md:self-start">
          <h2 className="text-5xl leading-none text-cerise md:text-7xl">Votre mot sur le gâteau</h2>
          <div style={{ scale: ECHELLES[personnes] }} className="relative -mx-5 mt-2 aspect-square transition-[scale] duration-500 ease-out motion-reduce:transition-none md:-mx-6">
            <img src={gateau} alt="" loading="lazy" className="size-full" />
            <canvas ref={toile} role="img" aria-label={`Aperçu du gâteau avec le message « ${mot.trim() || 'Votre message'} »`} className="absolute inset-0 size-full" />
          </div>
          <p className="mt-2">Aperçu pour essayer votre texte. Le décor final se décide avec le pâtissier.</p>
        </div>

        <form onSubmit={e => { e.preventDefault(); ouvrirWhatsApp(message) }} className="space-y-7 rounded-3xl bg-creme p-5 md:p-9">
          <Choix legende="Vous cherchez" nom="type" options={TYPES} valeur={type} onChange={setType} />
          {estGateau && <>
            <label className="block font-semibold">Quel gâteau ?
              <select value={modele} onChange={e => setModele(e.target.value)} className="champ mt-2 font-normal">{MODELES.map(m => <option key={m}>{m}</option>)}</select>
            </label>
            <label className="block font-semibold">Le mot à écrire
              <input value={mot} onChange={e => setMot(e.target.value)} maxLength={28} placeholder="Joyeux anniversaire Awa" className="champ mt-2 font-normal" />
            </label>
          </>}
          <Choix legende="Pour combien de personnes ?" nom="personnes" options={PERSONNES} valeur={personnes} onChange={setPersonnes} />
          <label className="block font-semibold">Pour quel jour ?
            <input type="date" required min={aujourdhui()} value={date} onChange={e => setDate(e.target.value)} className="champ mt-2 font-normal" />
          </label>
          <div className="rounded-2xl bg-muted p-4">
            <p className="font-semibold">Votre message</p>
            <p className="mt-1 whitespace-pre-line">{message}</p>
          </div>
          <div className="space-y-3">
            <button className="bouton-plein w-full">Demander sur WhatsApp</button>
            <p>Gâteaux à partir de 6 000 F. Le restaurant vous confirme le prix exact.</p>
          </div>
        </form>
      </div>
    </section>
  )
}
