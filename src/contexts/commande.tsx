import { createContext, use, useEffect, useState, type ReactNode } from 'react'

/** `image` : la photo du produit composé par le client ; un plat de la carte garde la sienne. */
export type Ligne = { nom: string; prix: number; quantite: number; image?: string }
type Commande = {
  lignes: Ligne[]
  nombre: number
  total: number
  ajouter: (nom: string, prix: number, image?: Promise<string>) => void
  changer: (nom: string, quantite: number) => void
  vider: () => void
  /** Les lignes d'avant la dernière suppression, tant qu'on peut encore y revenir. */
  annuler?: () => void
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
  const [avant, setAvant] = useState<Ligne[]>()
  const [ouvert, setOuvert] = useState(false)

  useEffect(() => {
    try { localStorage.setItem(CLE, JSON.stringify(lignes)) } catch { /* stockage bloqué : la commande vit le temps de la visite */ }
  }, [lignes])

  const ajouter = (nom: string, prix: number, image?: Promise<string>) => {
    setAvant(undefined)
    setLignes(ls => ls.some(l => l.nom === nom)
      ? ls.map(l => l.nom === nom ? { ...l, quantite: l.quantite + 1 } : l)
      : [...ls, { nom, prix, quantite: 1 }])
    image?.then(url => setLignes(ls => ls.map(l => l.nom === nom ? { ...l, image: url } : l))).catch(erreur => console.error('Photo du produit manquante :', erreur))
  }
  const changer = (nom: string, quantite: number) => {
    setAvant(quantite > 0 ? undefined : lignes)
    setLignes(ls => ls.map(l => l.nom === nom ? { ...l, quantite } : l).filter(l => l.quantite > 0))
  }

  return (
    <Contexte value={{
      lignes, ajouter, changer, vider: () => { setAvant(lignes); setLignes([]) }, ouvert, setOuvert,
      annuler: avant && (() => { setLignes(avant); setAvant(undefined) }),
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
