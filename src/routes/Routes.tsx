import { useEffect, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { CARTE } from '@/constants/carte'
import { NOM } from '@/constants/infos'
import { Accueil } from '@/views/public/Accueil/Accueil'
import { Carte } from '@/views/public/Carte/Carte'
import { Commande } from '@/views/public/Commande/Commande'
import { Introuvable } from '@/views/public/Introuvable'
import { Rubrique } from '@/views/public/Rubrique/Rubrique'

const TITRES: Record<string, string> = {
  '/': `${NOM}, restaurant et pâtisserie à Yamoussoukro`,
  '/carte': `La carte et les prix, ${NOM}`,
  '/commande': `Ma commande, ${NOM}`,
  ...Object.fromEntries(CARTE.map(r => [`/carte/${r.id}`, `${r.titre} et prix, ${NOM}`])),
}

export function Pages() {
  const { pathname, hash, key } = useLocation()
  const precedente = useRef('')

  useEffect(() => {
    document.title = TITRES[pathname] ?? `Page introuvable, ${NOM}`
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: precedente.current === pathname ? 'auto' : 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
    precedente.current = pathname
  }, [pathname, hash, key])

  return (
    <Routes>
      <Route path="/" element={<Accueil />} />
      <Route path="/carte" element={<Carte />} />
      <Route path="/carte/:rubrique" element={<Rubrique />} />
      <Route path="/commande" element={<Commande />} />
      <Route path="*" element={<Introuvable />} />
    </Routes>
  )
}
