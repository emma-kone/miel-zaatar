import type { ReactNode, Ref } from 'react'
import { francs } from '@/utils/format'
import type { Etape } from './Suite'

type Props = { ref: Ref<HTMLDivElement>; etape: Etape; fond: string; titre: string; prix: number; texte: string; vue: ReactNode; children: ReactNode }

/** Le produit, son nom et son prix. Sur mobile, il reste en vue en haut de l'écran pendant qu'on le compose. */
export function Scene({ ref, etape, fond, titre, prix, texte, vue, children }: Props) {
  const compose = etape === 'composer'
  return (
    <div ref={ref} style={{ background: fond }} className={`scroll-mt-12 transition-colors duration-500 motion-reduce:transition-none overflow-hidden rounded-[2rem] text-center lg:sticky lg:top-40 lg:block lg:py-6 ${compose ? 'sticky top-32 z-[5] grid grid-cols-2 items-center gap-y-1 py-2 shadow-[0_10px_24px_rgb(53_18_26/.14)] md:top-36 lg:shadow-none' : 'relative py-6'}`}>
      <div aria-live="polite" className={`relative z-10 px-4 lg:min-h-36 lg:self-auto ${compose ? 'self-end' : 'min-h-36'}`}>
        <h3 className={`leading-tight lg:text-3xl ${compose ? 'text-xl' : 'text-3xl'}`}>{titre}</h3>
        <p className={`mt-1 font-titre tabular-nums text-cerise lg:text-5xl ${compose ? 'text-3xl' : 'text-5xl'}`}><span key={prix} className="prix-change inline-block">{francs(prix)} F</span></p>
        <p className={`mx-auto mt-1 max-w-sm text-balance ${compose ? 'max-lg:sr-only' : ''}`}>{texte}</p>
      </div>
      <div className={`mx-auto w-full ${compose ? 'max-lg:col-start-2 max-lg:row-span-2 max-lg:row-start-1 max-lg:max-w-72' : ''}`}>{vue}</div>
      <div className="relative z-10 flex min-h-12 flex-wrap items-center justify-center gap-1 px-1 sm:gap-2 sm:px-4">{children}</div>
    </div>
  )
}
