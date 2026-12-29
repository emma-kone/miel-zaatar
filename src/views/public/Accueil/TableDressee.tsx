import { useEffect, useRef, useState } from 'react'
import { Compteur } from '@/components/common/Compteur'
import { COUVERTS_MAX } from '@/constants/infos'
import { useDefilement } from '@/hooks/useDefilement'
import { adresse, chargerFilm, IMAGES } from '@/utils/film'
import { chargerVideo, type Video } from '@/utils/video'

const MOBILE = '(max-width: 767px)'
const MOUVEMENT_REDUIT = '(prefers-reduced-motion: reduce)'
/** Le film « capacite » agrandit la table d'une place toutes les 16 images, de 1 à 12 personnes. */
const PLACES = 12
const imageDe = (couverts: number) => (Math.min(PLACES, couverts) - 1) * 16

/** Défiler dresse la table ; changer le nombre de personnes l'allonge et approche les chaises. */
export function TableDressee({ couverts, onCouverts }: { couverts: number; onCouverts: (couverts: number) => void }) {
  const scene = useRef<HTMLDivElement>(null)
  const toileTable = useRef<HTMLCanvasElement>(null)
  const toile = useRef<HTMLCanvasElement>(null)
  const films = useRef<{ table: Video; capacite: ReturnType<typeof chargerFilm> }>(undefined)
  const image = useRef(imageDe(couverts))
  /* Passe à vrai au premier changement : la table reste alors dressée, à la bonne taille. */
  const modifiee = useRef(false)
  const [pret, setPret] = useState(false)
  /* L'agrandissement a pris le relais de la vidéo. */
  const [agrandie, setAgrandie] = useState(false)

  const dessiner = () => { if (modifiee.current && films.current?.capacite.dessiner(image.current / IMAGES)) setAgrandie(true) }

  useDefilement(scene, (s, visible) => films.current?.table.suivre(s, visible && !modifiee.current))

  useEffect(() => {
    if (matchMedia(MOUVEMENT_REDUIT).matches) return
    let attente = 0
    const mobile = matchMedia(MOBILE).matches
    const redessiner = () => { attente ||= requestAnimationFrame(() => { attente = 0; dessiner() }) }
    // Les films ne sont chargés qu'à l'approche de la section.
    const approche = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      approche.disconnect()
      films.current = {
        table: chargerVideo('table', toileTable.current!, () => { setPret(true); return 0 }, () => { modifiee.current = true; films.current?.capacite.affiner() }),
        capacite: chargerFilm('capacite', toile.current!, mobile, redessiner, 2, imageDe(PLACES)),
      }
      if (modifiee.current) films.current.capacite.affiner()
    }, { rootMargin: '150% 0px' })
    approche.observe(scene.current!)
    return () => { approche.disconnect(); cancelAnimationFrame(attente); films.current?.table.arreter(); films.current?.capacite.arreter() }
  }, [])

  useEffect(() => {
    const depart = image.current, ecart = imageDe(couverts) - depart
    if (!ecart) return
    modifiee.current = true
    films.current?.capacite.affiner()
    const duree = Math.min(1100, 450 + Math.abs(ecart) * 8), debut = performance.now()
    let boucle = requestAnimationFrame(function avancer(t) {
      const x = Math.min(1, Math.max(0, (t - debut) / duree))
      image.current = depart + ecart * (1 - (1 - x) ** 3)
      dessiner()
      if (x < 1) boucle = requestAnimationFrame(avancer)
    })
    return () => cancelAnimationFrame(boucle)
  }, [couverts])

  return (
    <div ref={scene} className="h-[170svh] motion-reduce:h-auto md:h-[190svh]">
      <div className="sticky top-0 flex h-svh min-h-[34rem] flex-col pb-20 pt-24 motion-reduce:static md:pb-6 md:pt-28">
        <h2 className="text-5xl leading-none text-cerise lg:[@media(min-height:50rem)]:text-7xl">Réservez votre table</h2>
        <p className="mt-4 max-w-md md:text-lg">Votre demande s'ouvre dans WhatsApp, prête à envoyer.</p>
        <div className="relative min-h-0 flex-1 max-md:-mx-5">
          <div className="absolute inset-0 m-auto aspect-square max-h-full max-w-full [mask-composite:intersect] [mask-image:linear-gradient(transparent,#000_5%),linear-gradient(90deg,transparent,#000_2%_98%,transparent)]">
            <picture className={pret || agrandie ? 'invisible' : ''}>
              <source media={`${MOBILE} and ${MOUVEMENT_REDUIT}`} srcSet={adresse('capacite', imageDe(couverts), true)} />
              <source media={MOUVEMENT_REDUIT} srcSet={adresse('capacite', imageDe(couverts), false)} />
              <source media={MOBILE} srcSet={adresse('table', 0, true)} />
              <img src={adresse('table', 0, false)} alt={`Une table dressée pour ${Math.min(PLACES, couverts)}, avec nappe, fleurs, bougie allumée et un carton « Réservé »`} loading="lazy" className="absolute size-full" />
            </picture>
            <canvas ref={toileTable} aria-hidden className={`absolute size-full ${agrandie ? 'invisible' : ''}`} />
            <canvas ref={toile} aria-hidden className="absolute size-full" />
          </div>
        </div>
        <p aria-live="polite" className="text-center font-semibold">
          {couverts > PLACES
            ? `Aperçu à ${PLACES} places. Pour ${couverts} personnes, le restaurant vous confirme l'installation.`
            : `Votre table pour ${couverts} personne${couverts > 1 ? 's' : ''}`}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 md:hidden">
          <Compteur valeur={couverts} libelle="personnes" min={1} max={COUVERTS_MAX} onChange={onCouverts} />
          <a href="#demande" className="bouton-plein">Remplir ma demande</a>
        </div>
      </div>
    </div>
  )
}
