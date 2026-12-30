import { estime, prixCarte, total, type Atelier, type Groupe, type Recette } from './atelier-outils'
import { LEVANT } from './ateliers-levant'

export type { Atelier, Calque, Groupe, Recette } from './atelier-outils'

/* ---------- Burger ---------- */

const CRUDITES = ['laitue', 'tomate', 'oignon', 'cornichon']
const BURGER: Groupe[] = [
  { titre: 'La viande', mode: 'un', choix: [
    { id: 'steak', nom: 'Steak', supplement: prixCarte('burgers', 'Hamburger simple') },
    { id: 'poulet', nom: 'Poulet pané', supplement: prixCarte('burgers', 'Chicken burger') },
    { id: 'poisson', nom: 'Poisson pané', supplement: 2500 }, // ESTIMÉ : Fish burger moins les frites
  ] },
  { titre: 'On ajoute', mode: 'plusieurs', choix: [
    { id: 'laitue', nom: 'Laitue', supplement: 0 }, { id: 'tomate', nom: 'Tomate', supplement: 0 }, { id: 'oignon', nom: 'Oignon', supplement: 0 }, { id: 'cornichon', nom: 'Cornichon', supplement: 0 },
    { id: 'fromage', nom: 'Fromage', supplement: 500 }, { id: 'oeuf', nom: 'Œuf', supplement: 500 }, { id: 'mais', nom: 'Maïs', supplement: 500 }, { id: 'double', nom: 'Deuxième viande', supplement: 1000 },
    { id: 'zinger', nom: 'Zinger épicé', supplement: 500 }, { id: 'frites', nom: 'Frites', supplement: 1000 }, { id: 'chips', nom: 'Chips', supplement: 500 }, // chips : ESTIMÉ
  ] },
  { titre: 'Les sauces', mode: 'plusieurs', choix: [
    { id: 'ketchup', nom: 'Ketchup', supplement: 0 }, { id: 'mayonnaise', nom: 'Mayonnaise', supplement: 0 }, { id: 'barbecue', nom: 'Barbecue', supplement: 1000 }, { id: 'maison', nom: 'Miel & Zaatar', supplement: 1000 },
  ] },
]
const EPAISSEUR: Record<string, number> = { 'pain-bas': 0.31, laitue: 0.13, tomate: 0.11, oignon: 0.1, cornichon: 0.07, steak: 0.26, poulet: 0.31, poisson: 0.26, fromage: 0.035, oeuf: 0.07, mais: 0.05, zinger: 0.31, chips: 0.1 }
function pileBurger(r: Recette) {
  const viande = r.find(id => ['steak', 'poulet', 'poisson'].includes(id))!, fromage = r.includes('fromage') ? ['fromage'] : []
  const si = (...ids: string[]) => ids.filter(id => r.includes(id))
  const etages = ['pain-bas', ...si('mayonnaise', ...CRUDITES), viande, ...fromage, ...(r.includes('double') ? [viande, ...fromage] : []), ...si('zinger', 'oeuf', 'mais', 'chips', 'ketchup', 'barbecue', 'maison'), 'pain-haut']
  let z = 0
  const burger = etages.map((image, i) => { const calque = { cle: `${image}${etages.indexOf(image) < i ? 2 : ''}`, image, z }; z += EPAISSEUR[image] ?? 0.025; return calque })
  return [...si('frites').map(image => ({ cle: image, image, z: 0, serre: 0.8 })), ...burger] // les frites entourent le pain, à même la boîte
}

/* ---------- Gaufre ---------- */

const GAUFRE: Groupe[] = [
  { titre: 'On étale', mode: 'un', choix: [
    { id: 'sucre', nom: 'Sucre glace', supplement: prixCarte('gaufres', 'Gaufre sucre') },
    { id: 'nutella', nom: 'Nutella', supplement: prixCarte('gaufres', 'Gaufre Nutella') },
    { id: 'lotus', nom: 'Lotus', supplement: 2000 }, { id: 'confiture', nom: 'Confiture', supplement: 1500 }, // ESTIMÉ
  ] },
  { titre: 'On ajoute', mode: 'plusieurs', choix: [ // ESTIMÉ, sauf la boule de glace
    { id: 'banane', nom: 'Banane', supplement: 500 }, { id: 'fraise', nom: 'Fraise', supplement: 500 }, { id: 'chantilly', nom: 'Chantilly', supplement: 500 },
    { id: 'vanille', nom: 'Boule vanille', supplement: prixCarte('glaces', '1 boule de glace') },
  ] },
]

/* ---------- Manakish ---------- */

const MANAKISH: Groupe[] = [{ titre: 'On garnit', mode: 'plusieurs', choix: [
  { id: 'zaatar', nom: 'Zaatar', supplement: 0 }, { id: 'fromage', nom: 'Fromage', supplement: 1000 }, { id: 'legumes', nom: 'Légumes', supplement: 1000 },
  { id: 'viande', nom: 'Viande', supplement: 1000 }, { id: 'jambon', nom: 'Jambon de bœuf', supplement: 1000 }, { id: 'merguez', nom: 'Merguez', supplement: 1000 },
] }]

/* ---------- Glace ---------- */

const PARFUMS: Groupe[] = [{ titre: 'Jusqu’à trois boules', mode: 'boules', choix: [
  ['vanille', 'Vanille'], ['chocolat', 'Chocolat'], ['fraise', 'Fraise'], ['cafe', 'Café'], ['caramel', 'Caramel'], ['mangue', 'Mangue'], ['menthe', 'Menthe'], ['citron', 'Citron'], ['malaga', 'Malaga'], ['americain', 'Américain'],
].map(([id, nom]) => ({ id, nom, supplement: 0 })) }]
export const COUPES = ['1 boule de glace', 'Coupe de 2 boules', 'Coupe de 3 boules']
const PLACES = [[[0, -0.25]], [[-0.36, -0.28], [0.36, -0.28]], [[-0.36, -0.28], [0.36, -0.28], [0, 0.36]]]

export const ATELIERS: Record<string, Atelier> = {
  ...LEVANT,
  burgers: {
    famille: 'burger', titre: 'Composez votre burger', nom: 'Votre burger', emballe: 'Votre burger est emballé', encore: 'Un autre burger', fond: '#fbdcc6',
    inclinaison: 64, largeurImage: 3, vue: { largeur: 3.3, centre: 0.72 }, boite: () => 'burger', depart: ['steak', ...CRUDITES, 'fromage'], groupes: BURGER,
    prix: r => total(BURGER, r) + (r.includes('double') && r.includes('fromage') ? 500 : 0),
    connus: [
      { nom: 'Hamburger simple', recette: ['steak', ...CRUDITES] }, { nom: 'Hamburger fromage', recette: ['steak', ...CRUDITES, 'fromage'] }, { nom: 'Hamburger œuf fromage', recette: ['steak', ...CRUDITES, 'fromage', 'oeuf'] },
      { nom: 'Burger barbecue', recette: ['steak', ...CRUDITES, 'barbecue', 'mayonnaise'] }, { nom: 'Double burger fromage', recette: ['steak', 'double', ...CRUDITES, 'fromage', 'ketchup', 'mayonnaise'] },
      { nom: 'Chicken burger', recette: ['poulet', 'laitue', 'tomate', 'cornichon', 'ketchup', 'mayonnaise'] }, { nom: 'Hamburger Miel & Zaatar', recette: ['poulet', 'laitue', 'tomate', 'cornichon', 'mais', 'maison'] },
      { nom: 'Hamburger et frites', recette: ['steak', ...CRUDITES, 'frites'] }, { nom: 'Fish burger', recette: ['poisson', 'laitue', 'tomate', 'cornichon', 'ketchup', 'mayonnaise', 'frites'] },
      { nom: 'Chicken burger et frites', recette: ['poulet', 'laitue', 'tomate', 'cornichon', 'ketchup', 'mayonnaise', 'frites'] },
      { nom: 'Chicken zinger burger', recette: ['poulet', 'zinger', 'laitue', 'tomate', 'cornichon', 'ketchup', 'mayonnaise', 'mais'] },
      { nom: 'Chicken zinger burger spécial', recette: ['poulet', 'zinger', 'laitue', 'tomate', 'cornichon', 'ketchup', 'mayonnaise', 'mais', 'frites', 'chips'] },
    ],
    libelle: estime('Burger composé'), pile: pileBurger,
  },
  gaufres: {
    famille: 'gaufre', titre: 'Composez votre gaufre', nom: 'Votre gaufre', emballe: 'Votre gaufre est emballée', encore: 'Une autre gaufre', fond: '#fbe6b8',
    inclinaison: 40, largeurImage: 3, vue: { largeur: 2.8, centre: 0.1 }, boite: () => 'gaufre', depart: ['nutella', 'fraise'], groupes: GAUFRE,
    prix: r => total(GAUFRE, r), connus: [{ nom: 'Gaufre Nutella', recette: ['nutella'] }, { nom: 'Gaufre sucre', recette: ['sucre'] }, { nom: 'Gaufre spéciale', recette: ['nutella', 'banane', 'fraise', 'chantilly'], suppose: true }], libelle: estime('Gaufre composée'),
    pile: r => {
      const deux = r.includes('chantilly') && r.includes('vanille')
      return ['gaufre', ...['sucre', 'nutella', 'lotus', 'confiture', 'banane', 'fraise', 'chantilly', 'vanille'].filter(id => r.includes(id))]
        .map(image => ({ cle: image, image, z: 0, x: deux ? { chantilly: -0.45, vanille: 0.45 }[image] : 0 }))
    },
  },
  manakishs: {
    famille: 'manakish', titre: 'Composez votre manakish', nom: 'Votre manakish', emballe: 'Votre manakish est emballé', encore: 'Un autre manakish', fond: '#efe5b9',
    inclinaison: 0, largeurImage: 3.36, vue: { largeur: 3.3, centre: 0 }, boite: () => 'pizza', depart: ['zaatar', 'fromage'], groupes: MANAKISH,
    prix: r => prixCarte('manakishs', 'Zaatar') + total(MANAKISH, r),
    connus: [
      { nom: 'Zaatar', recette: ['zaatar'] }, { nom: 'Zaatar et légumes', recette: ['zaatar', 'legumes'] }, { nom: 'Zaatar et fromage', recette: ['zaatar', 'fromage'] }, { nom: 'Fromage', recette: ['fromage'] }, { nom: 'Fromage et légumes', recette: ['fromage', 'legumes'] },
      { nom: 'Légumes', recette: ['legumes'] }, { nom: 'Jambon et fromage', recette: ['jambon', 'fromage'] }, { nom: 'Merguez et fromage', recette: ['merguez', 'fromage'] }, { nom: 'Viande et fromage', recette: ['viande', 'fromage'] }, { nom: 'Viande', recette: ['viande'] },
    ],
    libelle: estime('Manakish composé'),
    // zaatar et fromage se partagent la galette, moitié-moitié
    pile: r => ['pate', ...['zaatar', 'fromage', 'viande', 'legumes', 'jambon', 'merguez'].filter(id => r.includes(id))].map(image => ({ cle: image, image, z: 0, moitie: image === 'fromage' && r.includes('zaatar') })),
  },
  glaces: {
    famille: 'glace', titre: 'Composez votre coupe', nom: 'Votre coupe', emballe: 'Votre glace est prête à partir', encore: 'Une autre coupe', fond: '#fbdde0',
    inclinaison: 66, largeurImage: 3.4, vue: { largeur: 3.3, centre: 0.22 }, sol: { bas: 0.9, rayon: 1 }, couvercle: ['dome'], depart: ['vanille', 'fraise'], groupes: PARFUMS,
    prix: r => prixCarte('glaces', COUPES[Math.max(1, r.length) - 1]), connus: [], departs: { [COUPES[0]]: ['vanille'], [COUPES[1]]: ['vanille', 'fraise'], [COUPES[2]]: ['vanille', 'fraise', 'chocolat'] }, libelle: (r, details) => `${COUPES[r.length - 1]} : ${details}`,
    pile: r => [{ cle: 'pot', image: 'pot', z: 0 }, ...r.map((image, i) => ({ cle: `boule-${i}-${image}`, image, x: PLACES[r.length - 1][i][0], z: PLACES[r.length - 1][i][1] })), { cle: 'pot-devant', image: 'pot-devant', z: 0, devant: true }],
  },
}
