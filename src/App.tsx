import { BrowserRouter } from 'react-router'
import { Panier } from '@/components/commande/Panier'
import { BarreMobile } from '@/components/navigation/BarreMobile'
import { EnTete } from '@/components/navigation/EnTete'
import { PiedDePage } from '@/components/navigation/PiedDePage'
import { CommandeProvider } from '@/contexts/commande'
import { Pages } from '@/routes/Routes'

export const App = () => (
  <BrowserRouter>
    <CommandeProvider>
      <EnTete />
      <main><Pages /></main>
      <PiedDePage />
      <BarreMobile />
      <Panier />
    </CommandeProvider>
  </BrowserRouter>
)
