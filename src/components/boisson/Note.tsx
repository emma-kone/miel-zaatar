/** Le geste en cours, écrit de travers à côté du verre, avec une flèche qui le montre. */
export const Note = ({ texte }: { texte?: string }) => texte ? (
  <p key={texte} aria-hidden className="note pointer-events-none absolute left-[4%] top-[5%] max-w-[36%] -rotate-6 text-left font-titre text-[clamp(.95rem,4.6cqw,1.6rem)] leading-[1.05] text-cerise">
    {texte}
    <svg viewBox="0 0 62 40" className="ml-[45%] mt-1 w-[clamp(1.6rem,10cqw,3.2rem)] overflow-visible fill-none stroke-current stroke-[3]" strokeLinecap="round" strokeLinejoin="round"><path d="M2 4C18 6 30 30 56 30M46 22 57 30 47 37" /></svg>
  </p>
) : null
