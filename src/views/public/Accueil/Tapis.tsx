import { Link } from 'react-router'
import cesar from '@/assets/plats/cesar.webp'
import crepe from '@/assets/plats/crepe.webp'
import crispy from '@/assets/plats/crispy.webp'
import gaufre from '@/assets/plats/gaufre.webp'
import hommos from '@/assets/plats/hommos.webp'
import pizza from '@/assets/plats/pizza.webp'
import spag from '@/assets/plats/spag.webp'
import { SushiConveyorMenu, type ConveyorDish, type DishTier } from '@/components/ui/sushi-conveyor-menu'
import { CARTE } from '@/constants/carte'
import { useCommande } from '@/contexts/commande'
import { francs, intitule } from '@/utils/format'

const VEDETTES = [
  { nom: 'Pizza margherita', image: pizza, texte: 'Tomate, fromage et basilic.' },
  { nom: 'Crêpe choco banane', image: crepe, texte: 'La crêpe chocolat, à finir avant qu’elle refroidisse.' },
  { nom: 'Hommos', image: hommos, texte: 'La purée de pois chiches libanaise, à partager avec du pain.' },
  { nom: 'Plat de crispy', image: crispy, texte: 'Crispy de poulet, salade de choux et frites.' },
  { nom: 'Gaufre sucre', image: gaufre, texte: 'Une gaufre, du sucre, et rien de plus.' },
  { nom: 'Spaghetti bolognaise', image: spag, texte: 'Des spaghettis et une sauce tomate à la viande.' },
  { nom: 'Salade césar', image: cesar, texte: 'Laitue, morceaux de poulet, parmesan et pain grillé.' },
]
const PALIERS = [1000, 2000, 3000, 5000]
const PLATS = CARTE.flatMap(r => r.plats)

const trouver = (nom: string) => {
  const { nom: libelle, prix: [{ prix, taille }] } = PLATS.find(p => p.nom === nom)!
  return { ligne: intitule(libelle, taille), prix, taille }
}
const ASSIETTES: ConveyorDish[] = VEDETTES.map(({ nom, image, texte }) => {
  const { prix, taille } = trouver(nom)
  return {
    id: nom, name: nom, image, description: texte, price: `${francs(prix)} F`,
    tier: (PALIERS.filter(p => prix > p).length + 1) as DishTier,
    details: taille ? [`Prix en taille ${taille}`] : undefined,
  }
})

export function Tapis() {
  const { ajouter } = useCommande()
  return (
    <SushiConveyorMenu
      id="contenu"
      aria-label="Plats qui défilent"
      items={ASSIETTES}
      heading="Servez-vous au passage"
      caption="Touchez une assiette pour la voir de près et l'ajouter à votre commande."
      action={<Link to="/carte" className="bouton-plein">Voir les {PLATS.length} choix de la carte</Link>}
      autoplay
      onAdd={({ id }) => { const { ligne, prix } = trouver(id); ajouter(ligne, prix) }}
      labels={{ add: 'Ajouter à ma commande', close: 'Fermer', previous: 'Assiette précédente', next: 'Assiette suivante', pause: 'Arrêter le tapis' }}
    />
  )
}
