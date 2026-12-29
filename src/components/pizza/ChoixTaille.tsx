import { TAILLES, type Taille } from '@/constants/pizzas'

/** Les trois tailles, posées sur l'arc sous la pizza. */
export const ChoixTaille = ({ taille, onChange, disponibles }: { taille: Taille; onChange: (t: Taille) => void; disponibles: readonly Taille[] }) => (
  <div role="group" aria-label="Taille de la pizza" className="relative z-10 -mt-3 flex justify-center gap-5">
    {TAILLES.map(t => (
      <button key={t} type="button" aria-pressed={t === taille} disabled={!disponibles.includes(t)} onClick={() => onChange(t)}
        className="grid size-14 place-items-center rounded-full bg-card font-titre text-xl shadow-[0_6px_18px_rgb(53_18_26/.16)] transition-colors odd:-translate-y-4 disabled:opacity-35 aria-pressed:bg-encre aria-pressed:text-creme">
        <span aria-hidden>{t[0].toUpperCase()}</span><span className="sr-only">{t}</span>
      </button>
    ))}
  </div>
)
