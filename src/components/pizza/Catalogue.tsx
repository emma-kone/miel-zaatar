import { Plus, WandSparkles } from 'lucide-react'
import { PIZZAS, type Pizza } from '@/constants/pizzas'
import { useCommande } from '@/contexts/commande'
import { francs, intitule } from '@/utils/format'
import { PizzaVue } from './PizzaVue'

/** Les pizzas de la carte, telles quelles. Chaque ligne peut partir dans l'atelier pour être modifiée. */
export function Catalogue({ onPersonnaliser }: { onPersonnaliser: (pizza: Pizza) => void }) {
  const { lignes, ajouter } = useCommande()
  return (
    <ul className="grid gap-x-10 xl:grid-cols-2">
      {PIZZAS.map(pizza => (
        <li key={pizza.nom} className="grid grid-cols-[7rem_1fr] items-center gap-4 border-b border-border py-5 sm:grid-cols-[9rem_1fr] sm:gap-6">
          <PizzaVue recette={pizza.recette} />
          <div className="min-w-0">
            <h3 className="font-sans text-xl font-semibold">{pizza.nom}</h3>
            <p className="mt-0.5 text-muted-foreground">{pizza.detail}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {pizza.prix.map(({ prix, taille }) => {
                const ligne = intitule(pizza.nom, taille), quantite = lignes.find(l => l.nom === ligne)?.quantite
                return (
                  <button key={ligne} type="button" onClick={() => ajouter(ligne, prix)} aria-label={`Ajouter ${ligne}, ${francs(prix)} francs${quantite ? `, déjà ${quantite} dans la commande` : ''}`}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 font-semibold tabular-nums transition-colors ${quantite ? 'bg-cerise text-creme' : 'bg-muted hover:bg-dragee-clair'}`}>
                    <span className="font-normal">{taille}</span>{francs(prix)} F{quantite ? <span aria-hidden>×{quantite}</span> : <Plus aria-hidden className="size-4" />}
                  </button>
                )
              })}
            </div>
            <button type="button" onClick={() => onPersonnaliser(pizza)} className="mt-1 inline-flex min-h-11 items-center gap-2 font-semibold text-cerise underline-offset-4 hover:underline">
              <WandSparkles aria-hidden className="size-4" />Personnaliser<span className="sr-only"> la {pizza.nom}</span>
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
