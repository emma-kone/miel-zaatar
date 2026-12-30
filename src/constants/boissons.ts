import type verres from './verres.json'

export type Verre = keyof typeof verres
type Rvb = [number, number, number]
/** `opacite` : 1 pour un jus épais ou du lait, presque 0 pour de l'eau. */
export type Liquide = { couleur: Rvb; opacite: number }

export const LIQUIDES = {
  cafe: { couleur: [46, 22, 11], opacite: 1 }, cafeLong: { couleur: [104, 50, 20], opacite: 1 }, lait: { couleur: [252, 244, 230], opacite: 1 }, chocolat: { couleur: [104, 48, 20], opacite: 1 },
  the: { couleur: [178, 62, 6], opacite: 0.78 }, theMenthe: { couleur: [194, 134, 22], opacite: 0.66 }, theFruits: { couleur: [164, 10, 30], opacite: 0.78 }, theCitronNoir: { couleur: [112, 42, 8], opacite: 0.82 }, theGingembre: { couleur: [216, 146, 30], opacite: 0.66 },
  orange: { couleur: [250, 150, 16], opacite: 0.97 }, pamplemousse: { couleur: [242, 106, 74], opacite: 0.95 }, gingembre: { couleur: [226, 196, 118], opacite: 0.95 }, bissap: { couleur: [122, 6, 30], opacite: 0.93 },
  ananas: { couleur: [250, 212, 74], opacite: 0.97 }, pomme: { couleur: [218, 158, 42], opacite: 0.78 }, mangue: { couleur: [252, 160, 20], opacite: 1 },
  avocat: { couleur: [178, 198, 98], opacite: 1 }, banane: { couleur: [248, 228, 168], opacite: 1 }, fraise: { couleur: [240, 112, 118], opacite: 1 }, citron: { couleur: [218, 222, 124], opacite: 0.88 },
  menthe: { couleur: [16, 142, 76], opacite: 0.76 }, grenadine: { couleur: [204, 12, 30], opacite: 0.8 }, sodaOrange: { couleur: [252, 128, 6], opacite: 0.86 },
  eau: { couleur: [206, 228, 236], opacite: 0.2 }, cola: { couleur: [44, 12, 5], opacite: 0.96 }, vimto: { couleur: [84, 6, 32], opacite: 0.94 }, malt: { couleur: [230, 160, 24], opacite: 0.76 }, energie: { couleur: [226, 190, 36], opacite: 0.64 },
} satisfies Record<string, Liquide>
export type NomLiquide = keyof typeof LIQUIDES

export type Surface = 'lisse' | 'mousse' | 'crema' | 'cacao'
/** Ce que l'on sert : dans quel verre, ce que l'on y verse et dans quel ordre (`part` : fraction de la hauteur), puis ce que l'on pose. */
export type Boisson = {
  verre: Verre
  couches: { liquide: NomLiquide; part: number }[]
  surface?: Surface
  glacons?: boolean; bulles?: boolean; vapeur?: boolean; paille?: boolean
  /** Au bord du verre, ou à la surface pour la menthe. */
  garniture?: 'orange' | 'citron' | 'menthe' | 'fraise'
  /** Vendue fermée : elle part telle quelle, sans gobelet. */
  fermee?: 'canette' | 'bouteille'
}
/** Une boisson de la carte (`nom` exact du plat) et ses variantes, celles du champ `detail` de la carte. */
type Service = { plat: string; variantes: { nom?: string; boisson: Boisson }[] }

const chaude = (verre: Verre, surface: Surface, ...couches: [NomLiquide, number][]): Boisson => ({ verre, surface, vapeur: true, couches: couches.map(([liquide, part]) => ({ liquide, part })) })
const jus = (liquide: NomLiquide, garniture?: Boisson['garniture']): Boisson => ({ verre: 'verre', couches: [{ liquide, part: 0.84 }], paille: true, garniture })
const soda = (liquide: NomLiquide, garniture?: Boisson['garniture']): Boisson => ({ verre: 'verre', couches: [{ liquide, part: 0.8 }], glacons: true, bulles: true, garniture })
const lactee = (liquide: NomLiquide, garniture?: Boisson['garniture']): Boisson => ({ ...jus(liquide, garniture), couches: [{ liquide, part: 0.56 }, { liquide: 'lait', part: 0.28 }] })
const simple = (plat: string, boisson: Boisson): Service => ({ plat, variantes: [{ boisson }] })
const auChoix = (plat: string, ...variantes: [string, Boisson][]): Service => ({ plat, variantes: variantes.map(([nom, boisson]) => ({ nom, boisson })) })

const EAU = { ...soda('eau'), bulles: false }
/** Toutes les variantes partent dans le même contenant. */
const fermee = (contenant: Boisson['fermee'], { plat, variantes }: Service): Service => ({ plat, variantes: variantes.map(v => ({ ...v, boisson: { ...v.boisson, fermee: contenant } })) })
export const SERVICES: Record<string, { titre: string; fond: string; services: Service[] }> = {
  'boissons-chaudes': { titre: 'Servez-vous une boisson chaude', fond: '#ecd3b8', services: [
    auChoix('Nescafé stick ou thé Lipton', ['Nescafé', chaude('tasse', 'lisse', ['cafe', 0.8])], ['Thé Lipton', chaude('verre-the', 'lisse', ['the', 0.8])]),
    auChoix('Thé parfumé', ['Menthe', { ...chaude('verre-the', 'lisse', ['theMenthe', 0.8]), garniture: 'menthe' }], ['Fruit rouge', chaude('verre-the', 'lisse', ['theFruits', 0.8])], ['Citron noir', chaude('verre-the', 'lisse', ['theCitronNoir', 0.8])], ['Gingembre', chaude('verre-the', 'lisse', ['theGingembre', 0.8])]),
    simple('Thé libanais', chaude('verre-the', 'lisse', ['the', 0.82])),
    simple('Cappuccino', chaude('tasse', 'cacao', ['cafe', 0.34], ['lait', 0.5])),
    simple('Chocolat chaud', chaude('tasse', 'mousse', ['chocolat', 0.82])),
    simple('Café au lait', chaude('tasse', 'mousse', ['cafeLong', 0.42], ['lait', 0.4])),
    simple('Café turc', chaude('tasse-expresso', 'crema', ['cafe', 0.8])),
    simple('Nespresso', chaude('tasse-expresso', 'crema', ['cafe', 0.7])),
  ] },
  jus: { titre: 'Servez-vous un jus', fond: '#fbdfb6', services: [
    auChoix("Jus nature d'agrumes et sirops", ['Orange', jus('orange', 'orange')], ['Pamplemousse', jus('pamplemousse')], ['Gingembre', jus('gingembre')], ['Bissap', { ...jus('bissap', 'menthe'), glacons: true }]),
    auChoix('Jus nature de fruits', ['Ananas', jus('ananas')], ['Pomme', { ...jus('pomme'), glacons: true }], ['Mangue', jus('mangue')]),
    simple("Jus d'avocat au miel et lait", lactee('avocat')),
    simple('Jus de banane au miel et lait', lactee('banane')),
    simple('Jus de fraise au miel et lait', lactee('fraise', 'fraise')),
    simple('Jus de citron à la menthe et miel', { ...jus('citron', 'citron'), glacons: true }),
    auChoix('Frisco', ['Menthe', { ...jus('menthe', 'menthe'), glacons: true }], ['Grenadine', { ...jus('grenadine'), glacons: true }], ['Orange', { ...jus('sodaOrange', 'orange'), glacons: true }]),
  ] },
  'boissons-fraiches': { titre: 'Servez-vous une boisson fraîche', fond: '#cfe8e4', services: [
    fermee('bouteille', simple('Eau minérale 0,5 l', EAU)), fermee('bouteille', simple('Eau minérale 1,5 l', EAU)), fermee('bouteille', simple('Perrier', soda('eau', 'citron'))),
    fermee('bouteille', auChoix('Freez, Laziza ou Bavaria', ['Freez', soda('grenadine')], ['Laziza', soda('malt')], ['Bavaria', soda('malt')])),
    fermee('canette', auChoix('Sucrerie en canette', ['Coca-Cola', soda('cola', 'citron')], ['Fanta', soda('sodaOrange')], ['Sprite', soda('eau', 'citron')], ['Orangina', soda('orange', 'orange')])),
    fermee('bouteille', auChoix('Sucrerie en bouteille', ['Pepsi', soda('cola')], ['Fanta', soda('sodaOrange')], ['Seven Up', soda('eau', 'citron')], ['Vimto', soda('vimto')], ['Ivorio', soda('malt')])),
    fermee('canette', auChoix('Boisson énergétique', ['Codys Energy', soda('energie')], ['Bazooka', soda('energie')])),
    fermee('canette', simple('Red Bull', soda('energie'))),
  ] },
}
