import { useRef, useState } from 'react'
import { PIZZAS, type Pizza, type Recette, type Taille } from '@/constants/pizzas'
import { useSelection } from '@/hooks/useSelection'
import type { Selection } from '@/utils/personnaliser'
import { Catalogue } from './Catalogue'
import { Compositeur } from './Compositeur'
import { Moities } from './Moities'

const MODES = [
  { id: 'catalogue', nom: 'Le catalogue' },
  { id: 'moities', nom: 'Moitié-moitié' },
  { id: 'composer', nom: 'Je compose' },
] as const

/** Trois façons de commander une pizza, qui partagent la même taille et la même recette. */
export function Atelier({ selection }: { selection?: Selection }) {
  const haut = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<(typeof MODES)[number]['id']>('catalogue')
  const [taille, setTaille] = useState<Taille>('moyenne')
  const [recette, setRecette] = useState<Recette>(PIZZAS[0].recette)
  useSelection(selection, plat => { setRecette(PIZZAS.find(p => p.nom === plat)!.recette); setMode('composer') })
  const personnaliser = (pizza: Pizza) => { setRecette(pizza.recette); setMode('composer'); haut.current?.scrollIntoView() }

  return (
    <div ref={haut} className="scroll-mt-40 print:hidden md:scroll-mt-28">
      <div role="group" aria-label="Façon de commander" className="mb-6 mt-5 grid grid-cols-3 rounded-full bg-muted p-1 sm:max-w-lg">
        {MODES.map(({ id, nom }) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}
            className="min-h-12 rounded-full px-1 text-[.95rem] font-semibold leading-tight aria-pressed:bg-card aria-pressed:text-cerise aria-pressed:shadow-[0_2px_10px_rgb(53_18_26/.14)] sm:text-base">{nom}</button>
        ))}
      </div>
      {mode === 'catalogue' && <Catalogue onPersonnaliser={personnaliser} />}
      {mode === 'moities' && <Moities taille={taille} setTaille={setTaille} />}
      {mode === 'composer' && <Compositeur recette={recette} setRecette={setRecette} taille={taille} setTaille={setTaille} />}
    </div>
  )
}
