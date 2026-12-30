import { Check, Plus } from 'lucide-react'

type Props = { image: string; nom: string; detail: string; choisie: boolean; nombre?: number; onClick: () => void }

/** Un ingrédient à ajouter ou à retirer. */
export const Tuile = ({ image, nom, detail, choisie, nombre, onClick }: Props) => (
  <li>
    <button type="button" aria-pressed={choisie} onClick={onClick}
      className="group relative flex h-full w-full flex-col items-center rounded-3xl border-2 border-transparent bg-card px-2 pb-3 pt-2 text-center text-sm font-semibold leading-tight shadow-[0_4px_16px_rgb(53_18_26/.08)] transition-transform active:scale-95 aria-pressed:border-tomate">
      <img src={image} alt="" loading="lazy" className="aspect-[5/4] w-full object-contain transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none" />
      {nom}
      <span className="mt-0.5 font-normal tabular-nums text-muted-foreground">{detail}</span>
      <span aria-hidden className={`absolute right-2 top-2 grid size-6 place-items-center rounded-full ${choisie ? 'bg-tomate text-white' : 'bg-muted'}`}>{nombre ? nombre : choisie ? <Check className="size-4" /> : <Plus className="size-4" />}</span>
    </button>
  </li>
)
