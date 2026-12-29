import { CARTE, type Plat, type Rubrique } from '@/constants/carte'

export type Bloc = { rubrique: Rubrique; plats: Plat[]; suite: boolean }
export type PageCarnet = Bloc[]

/* Hauteurs en centièmes de la largeur d'une page : la mise en page est identique sur tous les écrans. */
const HAUTEUR = 129, TITRE = 15, PHOTO = 14
const hauteur = ({ nom, detail, prix }: Plat) =>
  2.8 + Math.max(PHOTO, 5.6 * Math.ceil(nom.length / (prix.length > 1 ? 28 : 22)) + (detail ? 4.8 * Math.ceil(detail.length / 34) : 0)) + (prix.length > 1 ? 7 : 0)

/** Répartit la carte sur les pages : une rubrique qui tient sur une page n'est jamais coupée. */
export function paginer(): PageCarnet[] {
  const pages: PageCarnet[] = [[]]
  let reste = HAUTEUR
  const tourner = () => { pages.push([]); reste = HAUTEUR }

  for (const rubrique of CARTE) {
    const total = TITRE + rubrique.plats.reduce((h, p) => h + hauteur(p), 0)
    if (reste < HAUTEUR && total > reste) tourner()
    let bloc: Bloc = { rubrique, plats: [], suite: false }
    pages.at(-1)!.push(bloc)
    reste -= TITRE
    for (const plat of rubrique.plats) {
      if (hauteur(plat) > reste) {
        tourner()
        bloc = { rubrique, plats: [], suite: true }
        pages.at(-1)!.push(bloc)
        reste -= TITRE
      }
      bloc.plats.push(plat)
      reste -= hauteur(plat)
    }
  }
  return pages
}
