import { createContext, use, useEffect, useState, type ReactNode } from 'react'

export type Ligne = { nom: string; prix: number; quantite: number }
type Commande = {
  lignes: Ligne[]
  nombre: number
  total: number
  ajouter: (nom: string, prix: number) => void
  changer: (nom: string, quantite: number) => void
  vider: () => void
  ouvert: boolean
  setOuvert: (ouvert: boolean) => void
}

const CLE = 'miel-zaatar-commande'
const Contexte = createContext<Commande | null>(null)

function lire(): Ligne[] {
  try {
    const lignes = JSON.parse(localStorage.getItem(CLE) ?? '[]')
    return Array.isArray(lignes) ? lignes.filter(l => l?.nom && l.prix > 0 && l.quantite > 0) : []
  } catch {
    return []
  }
}

export function CommandeProvider({ children }: { children: ReactNode }) {
  const [lignes, setLignes] = useState(lire)
  const [ouvert, setOuvert] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(CLE, JSON.stringify(lignes)) } catch { /* stockage bloqué : la commande vit le temps de la visite */ }
  }, [lignes])

  const ajouter = (nom: string, prix: number) => setLignes(ls => ls.some(l => l.nom === nom)
    ? ls.map(l => l.nom === nom ? { ...l, quantite: l.quantite + 1 } : l)
    : [...ls, { nom, prix, quantite: 1 }])
  const changer = (nom: string, quantite: number) => setLignes(ls => ls.map(l => l.nom === nom ? { ...l, quantite } : l).filter(l => l.quantite > 0))

  return (
    <Contexte value={{
      lignes, ajouter, changer, vider: () => setLignes([]), ouvert, setOuvert,
      nombre: lignes.reduce((n, l) => n + l.quantite, 0),
      total: lignes.reduce((n, l) => n + l.quantite * l.prix, 0),
    }}>
      {children}
    </Contexte>
  )
}

export function useCommande() {
  const commande = use(Contexte)
  if (!commande) throw new Error('useCommande doit être utilisé dans CommandeProvider')
  return commande
}
