import { choix, estime, prixCarte, total, type Atelier, type Calque, type Connu, type Groupe, type Recette } from './atelier-outils'

/* ---------- Chawarma ---------- */

const CRUDITES = ['laitue', 'tomate', 'oignon', 'cornichon']
const CHAWARMA: Groupe[] = [
  { titre: 'Servi comment ?', mode: 'un', choix: choix(
    ['pita', 'Pain libanais', prixCarte('chawarmas', 'Chawarma poulet')],
    ['tortilla', 'Tortilla', prixCarte('chawarmas', 'Chawarma tortilla') - 500], // sans les frites
    ['assiette', 'En plat', prixCarte('chawarmas', 'Plat de chawarma poulet') - 500],
    ['hommos', 'Plat et hommos', prixCarte('chawarmas', 'Chawarma et plat de hommos')],
  ) },
  { titre: 'La viande', mode: 'un', choix: choix(['poulet', 'Poulet'], ['viande', 'Viande'], ['mixte', 'Les deux']) },
  { titre: 'On garnit', mode: 'plusieurs', choix: choix(['laitue', 'Laitue'], ['tomate', 'Tomate'], ['oignon', 'Oignon'], ['cornichon', 'Cornichon'], ['persil', 'Persil'], ['frites', 'Frites', 500]) }, // frites : déduit du chawarma turc
  { titre: 'Les sauces', mode: 'plusieurs', choix: choix(['ail', 'Pâte à l’ail'], ['tarator', 'Tarator']) },
]
/** La carte ne dit pas la viande de ces plats : le client la choisit, et la commande la précise. */
const selonViande = (nom: string, reste: Recette): Connu[] => [['poulet', 'poulet'], ['viande', 'viande'], ['mixte', 'poulet et viande']].map(([id, precision]) => ({ nom, precision, recette: [id, ...reste] }))

const si = (r: Recette, ...ids: string[]) => ids.filter(id => r.includes(id))
function pileChawarma(r: Recette): Calque[] {
  const viande = si(r, 'poulet', 'viande', 'mixte')[0]
  if (r.includes('pita') || r.includes('tortilla')) {
    const HAUTEURS: Record<string, number> = { laitue: 0.05, [viande]: 0.08, tomate: 0.17, frites: 0.2, oignon: 0.24, cornichon: 0.24, persil: 0.28, ail: 0.28, tarator: 0.28 }
    return si(r, 'pita', 'tortilla', 'laitue', viande, 'tomate', 'frites', 'oignon', 'cornichon', 'persil', 'ail', 'tarator').map(image => ({ cle: image, image, z: HAUTEURS[image] ?? 0 }))
  }
  // dans la barquette, chacun a son coin : la viande au fond, les crudités devant, les frites et le hommos à droite
  const hommos = r.includes('hommos')
  const tas = (image: string, x: number, places: [y: number, z: number][], echelle = 0.62): Calque[] => places.map(([y, z], i) => ({ cle: `${image}${i || ''}`, image, x: x + (i % 2) * 0.03, y, z, echelle, miroir: i % 2 > 0 }))
  return [
    { cle: 'barquette', image: 'assiette', z: 0 },
    ...(hommos && !r.includes('frites') ? tas('pita', 0.68, [[0.42, 0.03]], 0.32) : []),
    ...tas(viande, -0.6, [[0.52, 0.03], [0.38, 0.06], [0.24, 0.09]]),
    ...(r.includes('frites') ? tas('frites', 0.64, hommos ? [[0.5, 0.03], [0.38, 0.07]] : [[0.42, 0.03], [0.16, 0.05], [-0.1, 0.07], [-0.34, 0.05]]) : []),
    ...(hommos ? tas('hommos', 0.68, [[-0.4, 0.03]], 0.72) : []),
    ...si(r, ...CRUDITES, 'persil').flatMap((image, i) => tas(image, -0.6, [[-0.42, 0.03 + i * 0.03]])),
    ...si(r, 'ail', 'tarator').flatMap(image => tas(image, -0.6, [[0.32, 0.22]])),
  ]
}

/* ---------- Salade ---------- */

const PLAT_SALADE = (nom: string) => prixCarte('entrees', nom)
const SALADE: Groupe[] = [
  { titre: 'La base', mode: 'un', choix: choix(['laitue', 'Laitue', PLAT_SALADE('Salade fraîche')], ['chou', 'Chou', PLAT_SALADE('Salade de choux')], ['persil', 'Persil et boulgour', PLAT_SALADE('Taboulé')], ['lit-avocat', 'Avocat', PLAT_SALADE('Salade avocat')]) },
  { titre: 'Les crudités', mode: 'plusieurs', choix: choix(['tomate', 'Tomate'], ['concombre', 'Concombre'], ['carotte', 'Carotte'], ['mais', 'Maïs'], ['oignon', 'Oignon'], ['menthe', 'Menthe']) },
  // ESTIMÉ d'après l'écart entre deux salades de la carte
  { titre: 'On ajoute', mode: 'plusieurs', choix: choix(['avocat', 'Avocat', 500], ['oeuf', 'Œuf', 500], ['thon', 'Thon', 500], ['poulet', 'Poulet', 2000], ['crevette', 'Crevettes', 3000], ['parmesan', 'Parmesan', 500], ['croutons', 'Pain grillé', 500]) },
  { titre: 'La sauce', mode: 'plusieurs', choix: choix(['vinaigrette', 'Vinaigrette'], ['mayonnaise', 'Mayonnaise']) },
]
/** Du fond du bol vers le dessus. */
const COUCHES = ['laitue', 'chou', 'persil', 'lit-avocat', 'mais', 'carotte', 'croutons', 'tomate', 'concombre', 'oignon', 'poulet', 'thon', 'avocat', 'crevette', 'parmesan', 'oeuf', 'menthe', 'vinaigrette', 'mayonnaise']

const LEGUMES = ['tomate', 'concombre', 'oignon']
export const LEVANT: Record<string, Atelier> = {
  chawarmas: {
    famille: 'chawarma', titre: 'Composez votre chawarma', nom: 'Votre chawarma', emballe: 'Votre chawarma est emballé', encore: 'Un autre chawarma', fond: '#fbd3bb',
    inclinaison: 42, largeurImage: 3.4, vue: { largeur: 3.2, centre: 0 }, boite: r => si(r, 'pita', 'tortilla')[0] as 'pita' | 'tortilla' | undefined ?? 'barquette',
    depart: ['pita', 'poulet', ...CRUDITES, 'ail'], groupes: CHAWARMA, prix: r => total(CHAWARMA, r),
    connus: [
      { nom: 'Chawarma poulet', recette: ['pita', 'poulet', ...CRUDITES, 'ail'] },
      { nom: 'Chawarma viande', recette: ['pita', 'viande', ...CRUDITES, 'persil', 'tarator'] },
      { nom: 'Chawarma mixte', recette: ['pita', 'mixte', ...CRUDITES, 'ail'], suppose: true },
      ...selonViande('Chawarma turc', ['pita', 'cornichon', 'ail', 'frites']),
      ...selonViande('Chawarma tortilla', ['tortilla', 'laitue', 'tomate', 'cornichon', 'frites']),
      { nom: 'Plat de chawarma viande', recette: ['assiette', 'viande', 'frites', ...CRUDITES, 'tarator'] },
      { nom: 'Plat de chawarma poulet', recette: ['assiette', 'poulet', 'frites', 'ail'] },
      { nom: 'Plat de chawarma mixte', recette: ['assiette', 'mixte', 'frites', ...CRUDITES] },
      ...selonViande('Chawarma et plat de hommos', ['hommos', 'cornichon', 'tomate']),
    ],
    libelle: estime('Chawarma composé'), pile: pileChawarma,
  },
  entrees: {
    famille: 'salade', titre: 'Composez votre salade', nom: 'Votre salade', emballe: 'Votre salade est prête à partir', encore: 'Une autre salade', fond: '#d8e6bd',
    inclinaison: 48, largeurImage: 3.4, vue: { largeur: 3.2, centre: 0.02 }, sol: { bas: 0.62, rayon: 1.05 }, couvercle: ['couvercle', 'bandeau'],
    depart: ['laitue', ...LEGUMES, 'carotte', 'mais', 'thon', 'oeuf', 'avocat'], groupes: SALADE, prix: r => total(SALADE, r),
    connus: [
      { nom: 'Salade mixte', recette: ['laitue', ...LEGUMES, 'carotte', 'mais', 'thon', 'oeuf', 'avocat'] },
      { nom: 'Salade fraîche', recette: ['laitue', 'tomate', 'concombre', 'menthe'] },
      { nom: 'Salade de choux', recette: ['chou', 'carotte', 'mais', 'mayonnaise'] },
      { nom: 'Salade crevette', recette: ['laitue', 'crevette', 'mais', 'tomate', 'vinaigrette'] },
      { nom: 'Salade césar', recette: ['laitue', 'poulet', 'parmesan', 'croutons'] },
      { nom: 'Salade au thon', recette: ['laitue', ...LEGUMES, 'mais', 'thon'] },
      { nom: 'Avocat crevette', recette: ['lit-avocat', 'crevette', 'mayonnaise'] },
      { nom: 'Salade avocat', recette: ['laitue', ...LEGUMES, 'mais', 'avocat'] },
      // recettes traditionnelles : la carte écrit seulement « spécialité libanaise »
      { nom: 'Fatouche', recette: ['laitue', ...LEGUMES, 'menthe', 'croutons', 'vinaigrette'], suppose: true },
      { nom: 'Taboulé', recette: ['persil', 'tomate', 'oignon', 'menthe', 'vinaigrette'], suppose: true },
    ],
    libelle: estime('Salade composée'),
    pile: r => [{ cle: 'bol', image: 'bol', z: 0 }, ...si(r, ...COUCHES).map(image => ({ cle: image, image, z: 0 })), { cle: 'bol-devant', image: 'bol-devant', z: 0, devant: true }],
  },
}
