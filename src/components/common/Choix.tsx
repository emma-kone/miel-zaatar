type Props<T extends string> = { legende: string; nom: string; options: readonly T[]; valeur: NoInfer<T>; onChange: (v: NoInfer<T>) => void }

/** Groupe de boutons radio présenté en pastilles. */
export const Choix = <T extends string>({ legende, nom, options, valeur, onChange }: Props<T>) => (
  <fieldset>
    <legend className="mb-2 font-semibold">{legende}</legend>
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
        <label key={o} className="cursor-pointer rounded-full border border-border bg-card px-4 py-2.5 text-card-foreground transition-colors has-checked:border-cerise has-checked:bg-cerise has-checked:text-creme has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring">
          <input type="radio" name={nom} value={o} checked={o === valeur} onChange={() => onChange(o)} className="sr-only" />{o}
        </label>
      ))}
    </div>
  </fieldset>
)
