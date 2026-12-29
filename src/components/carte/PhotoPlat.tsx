const PHOTOS = import.meta.glob<string>('@/assets/vignettes/*.webp', { eager: true, import: 'default', query: '?url' })

/** La photo ronde d'un plat ; son nom est toujours écrit à côté, elle reste donc muette pour les lecteurs d'écran. */
export const PhotoPlat = ({ nom, className }: { nom: string; className: string }) => (
  <img src={PHOTOS[`/src/assets/vignettes/${nom}.webp`]} alt="" width={320} height={320} loading="lazy" decoding="async" className={`rounded-full bg-muted object-cover ${className}`} />
)
