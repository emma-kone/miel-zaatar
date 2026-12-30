import { useCommande } from '@/contexts/commande'

export type Etape = 'composer' | 'emballer' | 'prete'

/** Sous l'animation : la passer, puis voir sa commande ou recommencer. */
export function Suite({ etape, encore, setEtape }: { etape: Etape; encore: string; setEtape: (e: Etape) => void }) {
  const { setOuvert } = useCommande()
  if (etape === 'composer') return null
  return etape === 'emballer'
    ? <button type="button" onClick={() => setEtape('composer')} className="min-h-12 px-5 font-semibold underline underline-offset-4">Passer l'animation</button>
    : <>
      <button type="button" onClick={() => setOuvert(true)} className="bouton-plein">Voir ma commande</button>
      <button type="button" onClick={() => setEtape('composer')} className="bouton-clair">{encore}</button>
    </>
}
