import { WHATSAPP } from '@/constants/infos'

export const lienWhatsApp = (message: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`
export const ouvrirWhatsApp = (message: string) => window.open(lienWhatsApp(message), '_blank', 'noopener')
