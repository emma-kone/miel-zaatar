import { ShoppingBag } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useCommande } from '@/contexts/commande'

const LIENS = [['/carte', 'La carte'], ['/#gateaux', 'Gâteaux'], ['/#livraison', 'Livraison'], ['/#reserver', 'Réserver']] as const

export function EnTete() {
  const { nombre, setOuvert } = useCommande()
  const surCommande = useLocation().pathname === '/commande'
  return (
    <header className="fixed inset-x-0 top-0 z-40 p-3 md:p-5 print:hidden">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:rounded-full focus:bg-creme focus:px-5 focus:py-3">Aller au contenu</a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-full bg-creme py-2 pl-5 pr-2 text-encre shadow-[0_6px_24px_rgb(53_18_26/.14)]">
        <Link to="/" className="whitespace-nowrap font-titre text-xl"><span className="text-cerise">Miel</span> <span className="text-persil-vif">&amp; Zaatar</span></Link>
        <nav aria-label="Principale" className="hidden gap-7 font-semibold md:flex">
          {LIENS.map(([vers, nom]) => <Link key={vers} to={vers} className="py-2 underline-offset-8 hover:underline">{nom}</Link>)}
        </nav>
        <div className="flex items-center gap-1">
          <Link to="/carte" className="px-3 py-2.5 font-semibold md:hidden">La carte</Link>
          <Link to="/commande" aria-current={surCommande ? 'page' : undefined} onClick={e => { if (!surCommande) { e.preventDefault(); setOuvert(true) } }} className="bouton-plein min-h-11 px-4 py-2">
            <ShoppingBag aria-hidden className="size-5" /><span className="max-sm:sr-only">Ma commande</span>
            <span aria-live="polite" className="tabular-nums">{nombre}<span className="sr-only"> articles</span></span>
          </Link>
        </div>
      </div>
    </header>
  )
}
