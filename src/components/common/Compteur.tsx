import { Minus, Plus } from 'lucide-react'

type Props = { valeur: number; libelle: string; min?: number; max?: number; onChange: (n: number) => void }

export function Compteur({ valeur, libelle, min = 0, max = 99, onChange }: Props) {
  const bouton = 'grid size-11 place-items-center rounded-full border border-border bg-card text-card-foreground disabled:opacity-40'
  return (
    <div role="group" aria-label={libelle} className="inline-flex items-center gap-1">
      <button type="button" aria-label={`Moins : ${libelle}`} disabled={valeur <= min} onClick={() => onChange(valeur - 1)} className={bouton}><Minus aria-hidden className="size-4" /></button>
      <output className="min-w-9 text-center font-semibold tabular-nums">{valeur}</output>
      <button type="button" aria-label={`Plus : ${libelle}`} disabled={valeur >= max} onClick={() => onChange(valeur + 1)} className={bouton}><Plus aria-hidden className="size-4" /></button>
    </div>
  )
}
