import { ChevronLeft, ChevronRight, ShoppingBag, X } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { CARTE } from '@/constants/carte'
import { NOM } from '@/constants/infos'
import { useCommande } from '@/contexts/commande'
import { paginer } from '@/utils/pagination'
import { PageCarnet } from './PageCarnet'

const PAGES = paginer()
/** Faces du livre : couverture, sommaire, pages, et un dos (avec une page de garde si le compte est impair). */
const FACES = 2 + PAGES.length + (PAGES.length % 2 ? 1 : 2)
const faceDe = (rubrique: string) => 2 + PAGES.findIndex(p => p.some(b => b.rubrique.id === rubrique))

const large = matchMedia('(min-width: 768px) and (min-aspect-ratio: 1/1)')
const useDouble = () => useSyncExternalStore(f => { large.addEventListener('change', f); return () => large.removeEventListener('change', f) }, () => large.matches)
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const Couverture = ({ dos = false }: { dos?: boolean }) => (
  <div className="flex size-full flex-col items-center justify-center bg-[#5c2026] bg-[radial-gradient(circle_at_30%_20%,rgb(255_255_255/.1),transparent_60%),repeating-linear-gradient(0deg,rgb(0_0_0/.07)_0_1px,transparent_1px_3px),repeating-linear-gradient(90deg,rgb(0_0_0/.07)_0_1px,transparent_1px_3px)] text-center text-[#e8b65a]">
    <span aria-hidden className="absolute inset-[5cqw] border border-[#d8a24a]" />
    {dos
      ? <p className="px-[14cqw] text-[5cqw] leading-snug">{NOM}</p>
      : <><p className="font-titre text-[17cqw] leading-none">Menu</p><p className="mt-[4cqw] text-[5.4cqw]">{NOM}, Yamoussoukro</p></>}
  </div>
)

/** Le carnet vient se placer au centre de l'écran et se feuillette : glisser, boutons, flèches du clavier ou sommaire. */
export function Lecteur({ origine, rubrique, onFermer }: { origine: DOMRect; rubrique?: string; onFermer: () => void }) {
  const double = useDouble()
  const { nombre, setOuvert } = useCommande()
  const dialogue = useRef<HTMLDialogElement>(null)
  const livre = useRef<HTMLDivElement>(null)
  const feuilles = useRef<(HTMLDivElement | null)[]>([])
  const geste = useRef<{ x: number; feuille: number; sens: number; angle: number } | null>(null)
  const [face, setFace] = useState(0)

  /* En double page une feuille porte deux faces ; sur téléphone, une seule. */
  const parFeuille = double ? 2 : 1
  const nbFeuilles = FACES / parFeuille
  const tournees = double ? Math.ceil(face / 2) : face
  const maximum = double ? FACES : FACES - 1
  const aller = (vers: number) => setFace(Math.min(maximum, Math.max(0, vers)))
  const avancer = (sens: number) => aller(double ? (tournees + sens) * 2 : face + sens)

  useEffect(() => {
    const d = dialogue.current!, l = livre.current!
    if (!d.open) d.showModal()
    const but = l.getBoundingClientRect(), echelle = (origine.height * 0.66) / but.height
    const dx = origine.left + origine.width / 2 - but.left - but.width / 2, dy = origine.top + origine.height / 2 - but.top - but.height / 2
    const calme = reduit()
    if (!calme) l.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${echelle}) rotateY(-24deg) rotateZ(-3deg)` },
      { transform: 'none' },
    ], { duration: 850, easing: 'cubic-bezier(.2,.8,.2,1)' })
    const ouvrir = setTimeout(() => setFace(rubrique ? faceDe(rubrique) : 1), calme ? 0 : 700)
    return () => clearTimeout(ouvrir)
  }, [origine, rubrique])

  /* Glisser : la feuille suit le doigt. */
  const saisir = (e: React.PointerEvent) => { if (e.button === 0) geste.current = { x: e.clientX, feuille: -1, sens: 0, angle: 0 } }
  const glisser = (e: React.PointerEvent) => {
    const g = geste.current
    if (!g) return
    const dx = e.clientX - g.x
    if (!g.sens) {
      if (Math.abs(dx) < 10) return
      g.sens = dx < 0 ? 1 : -1
      g.feuille = g.sens > 0 ? tournees : tournees - 1
      if (g.feuille < 0 || g.feuille >= nbFeuilles || (!double && g.feuille === nbFeuilles - 1)) { geste.current = null; return }
      livre.current!.setPointerCapture(e.pointerId)
    }
    const part = Math.min(1, Math.max(0, (-dx * g.sens) / livre.current!.clientWidth))
    g.angle = g.sens > 0 ? -180 * part : -180 * (1 - part)
    const feuille = feuilles.current[g.feuille]!
    feuille.style.transition = 'none'
    feuille.style.transform = `translateZ(${nbFeuilles}px) rotateY(${g.angle}deg)`
  }
  const lacher = () => {
    const g = geste.current
    geste.current = null
    if (!g?.sens) return
    const feuille = feuilles.current[g.feuille]!
    const assez = g.sens > 0 ? g.angle < -35 : g.angle > -145
    feuille.style.transition = ''
    feuille.style.transform = ''
    if (assez) avancer(g.sens)
  }

  const contenu = (f: number): ReactNode => {
    if (f === 0) return <Couverture />
    if (f === 1) return (
      <>
        <h2 id="titre-carnet" className="mb-[3cqw] text-[9cqw] leading-none text-cerise">Sommaire</h2>
        <ul className="text-[4.1cqw]">
          {CARTE.map(r => (
            <li key={r.id}>
              <button type="button" onClick={() => aller(faceDe(r.id))} className="flex w-full items-baseline gap-[1.5cqw] rounded py-[.65cqw] text-left leading-[4.6cqw] hover:text-cerise">
                <span className="font-semibold">{r.titre}</span><span aria-hidden className="flex-1 border-b-2 border-dotted border-encre/30" /><span className="tabular-nums">{faceDe(r.id) - 1}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    )
    if (f === FACES - 1) return <Couverture dos />
    const page = PAGES[f - 2]
    return page && <PageCarnet contenu={page} numero={f - 1} proche={Math.abs(f - face) < 5} />
  }
  const visible = (f: number) => (double ? f === tournees * 2 - 1 || f === tournees * 2 : f === face)
  const rendreFace = (f: number, verso: boolean) => (
    <div key={f} inert={!visible(f)} className={`absolute inset-0 overflow-hidden backface-hidden [container-type:inline-size] ${visible(f) ? 'pointer-events-auto' : ''} ${verso ? 'rotate-y-180 rounded-l-lg' : 'rounded-r-lg'} ${f > 0 && f < FACES - 1 ? `bg-[#fbf3e2] text-encre ${verso ? 'shadow-[-7px_0_#5c2026,-7px_7px_#5c2026,-7px_-7px_#5c2026]' : 'shadow-[7px_0_#5c2026,7px_7px_#5c2026,7px_-7px_#5c2026]'}` : ''}`}>
      {f > 0 && f < FACES - 1 && <span aria-hidden className="pointer-events-none absolute inset-[3cqw] border border-[#c8944a]/60 outline outline-1 outline-offset-[-1.6cqw] outline-[#7d2a30]/35" />}
      <div className={f > 0 && f < FACES - 1 ? 'relative size-full px-[8.5cqw] pt-[8cqw]' : 'size-full'}>{contenu(f)}</div>
      <span aria-hidden className={`pointer-events-none absolute inset-y-0 w-[16%] ${verso ? 'right-0 bg-linear-to-l' : 'left-0 bg-linear-to-r'} from-black/20 to-transparent`} />
    </div>
  )

  const position = face === 0 ? 'Couverture' : face === 1 && !double ? 'Sommaire' : face >= FACES - 1 ? 'Dos du carnet' : `Page ${Math.max(1, double ? tournees * 2 - 2 : face - 1)} sur ${PAGES.length}`
  const decalage = double ? (tournees === 0 ? '-25%' : tournees === nbFeuilles ? '25%' : '0%') : '0%'

  return (
    <dialog ref={dialogue} aria-label="Le menu à feuilleter" onClose={onFermer}
      onKeyDown={e => { if (e.key === 'ArrowRight') avancer(1); if (e.key === 'ArrowLeft') avancer(-1) }}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#1d5a42,#0a241a)] text-creme">
      <div className="flex h-full flex-col items-center justify-between gap-2 p-3 [--h:min(calc(100dvh-9.5rem),calc((100vw-1.5rem)*var(--forme)))] [--forme:1.45] md:[--forme:.725]">
        <div className="flex w-full max-w-6xl items-center justify-between">
          <button type="button" onClick={() => setOuvert(true)} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-creme px-5 font-semibold text-encre"><ShoppingBag aria-hidden className="size-5" />Ma commande <span aria-live="polite" className="tabular-nums">{nombre}</span></button>
          <button type="button" onClick={onFermer} aria-label="Refermer le carnet" className="grid size-11 place-items-center rounded-full bg-creme text-encre"><X aria-hidden /></button>
        </div>

        <div className="[perspective:2200px]">
          <div ref={livre} onPointerDown={saisir} onPointerMove={glisser} onPointerUp={lacher} onPointerCancel={lacher}
            className="relative touch-pan-y select-none transform-3d" style={{ height: 'var(--h)', width: `calc(var(--h) / 1.45 * ${double ? 2 : 1})` }}>
            <div className="absolute inset-0 transition-transform duration-900 ease-in-out transform-3d motion-reduce:transition-none" style={{ transform: `translateX(${decalage})` }}>
              {Array.from({ length: nbFeuilles }, (_, i) => {
                const tournee = i < tournees
                return (
                  <div key={i} ref={e => { feuilles.current[i] = e }}
                    className="pointer-events-none absolute right-0 h-full origin-left transition-transform duration-900 ease-in-out transform-[translateZ(var(--z))_rotateY(var(--a))] transform-3d motion-reduce:transition-none"
                    style={{ width: `${50 * (3 - parFeuille)}%`, '--z': `${(tournee ? i : nbFeuilles - i) * 0.4}px`, '--a': tournee ? '-180deg' : '0deg' } as React.CSSProperties}>
                    {rendreFace(i * parFeuille, false)}
                    {double ? rendreFace(i * 2 + 1, true) : <div aria-hidden className="absolute inset-0 rotate-y-180 bg-[#f1e4cb] backface-hidden" />}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 pb-1">
          <button type="button" onClick={() => avancer(-1)} disabled={face === 0} aria-label="Page précédente" className="grid size-12 place-items-center rounded-full bg-creme text-encre disabled:opacity-40"><ChevronLeft aria-hidden /></button>
          <button type="button" onClick={() => aller(1)} className="min-h-12 rounded-full border border-creme/50 px-5 font-semibold">Sommaire</button>
          <p aria-live="polite" className="min-w-28 text-center tabular-nums">{position}</p>
          <button type="button" onClick={() => avancer(1)} disabled={face >= maximum} aria-label="Page suivante" className="grid size-12 place-items-center rounded-full bg-creme text-encre disabled:opacity-40"><ChevronRight aria-hidden /></button>
        </div>
      </div>
    </dialog>
  )
}
