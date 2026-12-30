import boissonsChaudes from '@/assets/plats/boissons-chaudes.webp'
import boissonsFraiches from '@/assets/plats/boissons-fraiches.webp'
import brochettes from '@/assets/photos/brochettes.webp'
import burgers from '@/assets/plats/burgers.webp'
import cesar from '@/assets/plats/cesar.webp'
import chawarmas from '@/assets/plats/chawarmas.webp'
import crepe from '@/assets/plats/crepe.webp'
import crispy from '@/assets/plats/crispy.webp'
import gaufre from '@/assets/plats/gaufre.webp'
import glaces from '@/assets/plats/glaces.webp'
import hommos from '@/assets/plats/hommos.webp'
import jus from '@/assets/plats/jus.webp'
import manakishs from '@/assets/vignettes/manakish-fromage-legumes.webp'
import petitDejeuner from '@/assets/plats/petit-dejeuner.webp'
import pizza from '@/assets/plats/pizza.webp'
import poissons from '@/assets/plats/poissons.webp'
import sandwichs from '@/assets/plats/sandwichs.webp'
import spag from '@/assets/plats/spag.webp'
import viennoiseries from '@/assets/plats/viennoiseries.webp'

type Apparence = { fond: string; encre: string; image: string }
const [ENCRE, CREME, CERISE] = ['#35121a', '#fff6ea', '#8c1429']

/** La couleur et la photo propres à chaque rubrique, par identifiant de `carte.json`. */
export const APPARENCES: Record<string, Apparence> = {
  'petit-dejeuner': { fond: '#f2c14e', encre: ENCRE, image: petitDejeuner },
  'petit-dejeuner-libanais': { fond: '#1d5a42', encre: CREME, image: hommos },
  entrees: { fond: '#a9c77b', encre: ENCRE, image: cesar },
  chawarmas: { fond: '#b93516', encre: CREME, image: chawarmas },
  burgers: { fond: CERISE, encre: CREME, image: burgers },
  poulets: { fond: '#e9a13b', encre: ENCRE, image: crispy },
  viandes: { fond: ENCRE, encre: CREME, image: brochettes },
  poissons: { fond: '#9cc6cf', encre: ENCRE, image: poissons },
  sandwichs: { fond: '#4f6a2c', encre: CREME, image: sandwichs },
  pizzas: { fond: '#123a2b', encre: CREME, image: pizza },
  manakishs: { fond: '#d3c27a', encre: ENCRE, image: manakishs },
  pates: { fond: '#ec8259', encre: ENCRE, image: spag },
  viennoiseries: { fond: '#e3b27a', encre: ENCRE, image: viennoiseries },
  crepes: { fond: '#f6b9c3', encre: CERISE, image: crepe },
  gaufres: { fond: '#f3d28c', encre: ENCRE, image: gaufre },
  glaces: { fond: '#fbdde0', encre: CERISE, image: glaces },
  'boissons-chaudes': { fond: '#5b2e1f', encre: CREME, image: boissonsChaudes },
  jus: { fond: '#ef9a4a', encre: ENCRE, image: jus },
  'boissons-fraiches': { fond: '#bfe0dd', encre: ENCRE, image: boissonsFraiches },
}
