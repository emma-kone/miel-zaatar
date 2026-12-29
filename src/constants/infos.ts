export const NOM = 'Miel & Zaatar'

/** Restaurant fictif : sans numéro, WhatsApp s'ouvre avec le message prêt et laisse choisir le destinataire. */
export const WHATSAPP = ''
export const MENTION_DEMO = "Site de démonstration : ce restaurant est fictif, aucune commande ni réservation n'est honorée."

export const ZONES = [
  { tarif: 500, quartiers: ['220 Logements', 'Assabou', "N'Zuessy", 'Millionnaire', '100 Logements garçons', 'Habitat', 'Énergie'] },
  { tarif: 1000, quartiers: ['Morofé', 'Nanan', 'INP-HB', '227 Logements', '100 Logements filles', 'Kokrenou', 'Sopim'] },
]

export const tarifLivraison = (quartier: string) => ZONES.find(z => z.quartiers.includes(quartier))?.tarif

/** Au-delà, la réservation se fait de vive voix. */
export const COUVERTS_MAX = 50
