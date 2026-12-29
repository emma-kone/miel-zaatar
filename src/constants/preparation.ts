/** Les deux recettes de l'ouverture : début de chaque étape dans le film (0 à 1). */
export const ETAPES: Record<'gateau' | 'pizza', [number, string][]> = {
  gateau: [
    [0, 'On verse la pâte'],
    [0.18, 'Elle dore au four'],
    [0.31, 'On monte les étages'],
    [0.46, 'On nappe de crème'],
    [0.555, 'Le chocolat coule'],
    [0.66, 'On décore sans compter'],
    [0.85, 'Et on coupe la première part'],
  ],
  pizza: [
    [0, 'On étale la pâte'],
    [0.13, 'La sauce tomate'],
    [0.27, 'Le fromage'],
    [0.425, 'Poivrons et olives'],
    [0.5, 'Au four, bien chaud'],
    [0.63, "Une pincée d'herbes"],
    [0.72, 'Et le fromage file'],
  ],
}

/** Passage au four : entrée, plein feu, sortie. */
export const FOUR = { gateau: [0.17, 0.2, 0.28, 0.33], pizza: [0.48, 0.52, 0.6, 0.65] } as const
