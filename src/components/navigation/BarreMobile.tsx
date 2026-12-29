import { CalendarDays, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { useCommande } from '@/contexts/commande'
import { francs } from '@/utils/format'

export function BarreMobile() {
  const { total, setOuvert } = useCommande()
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 bg-creme pb-[env(safe-area-inset-bottom)] font-semibold text-encre shadow-[0_-6px_24px_rgb(53_18_26/.16)] md:hidden print:hidden">
      <Link to="/#reserver" className="flex min-h-14 items-center justify-center gap-2"><CalendarDays aria-hidden className="size-5" />Réserver</Link>
      <button type="button" onClick={() => setOuvert(true)} className="flex min-h-14 items-center justify-center gap-2 border-l border-border"><ShoppingBag aria-hidden className="size-5" />{total ? `${francs(total)} F` : 'Ma commande'}</button>
    </div>
  )
}
