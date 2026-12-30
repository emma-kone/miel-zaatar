import { useState } from 'react'
import type { Selection } from '@/utils/personnaliser'

/** Recharge un atelier dès que le client part d'un autre plat, sans le démonter : seuls les ingrédients qui changent bougent. */
export function useSelection(selection: Selection | undefined, charger: (plat: string) => void) {
  const [vue, setVue] = useState<string>()
  if (selection && selection.cle !== vue) {
    setVue(selection.cle)
    charger(selection.nom)
  }
}
