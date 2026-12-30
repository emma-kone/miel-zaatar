import { RotateCcw } from 'lucide-react'
import { useEffect, useState } from 'react'
import { francs } from '@/utils/format'

/*
 * D'après « Receipt Checkout » de whosmariiia, 21st.dev (https://21st.dev/@whosmariiia/components/receipt-checkout) :
 * l'imprimante, le papier qui sort et le tampon. Le paiement est remplacé par l'envoi de la commande.
 */
type Props = {
  enseigne: string
  mention: string
  date: string
  articles: { nom: string; detail?: string; quantite: number; prix: number }[]
  /** Les lignes entre les articles et le total : sous-total, livraison, retrait. */
  resume: [nom: string, valeur: string][]
  total: string
  action: string
  /** Le tampon, et ce qu'il reste à faire. */
  tampon: { mot: string; texte: string }
}

/** Le reçu sort de l'imprimante dès qu'il est affiché, donc une fois la commande validée ; son bouton valide le formulaire qui l'entoure. */
export function ReceiptCheckout({ enseigne, mention, date, articles, resume, total, action, tampon }: Props) {
  const [tirage, setTirage] = useState(0)
  // WhatsApp s'ouvre par-dessus : le reçu ressort au retour du client, pour qu'il le voie
  useEffect(() => {
    const revenir = () => { if (document.visibilityState === 'visible') { setTirage(n => n + 1); document.removeEventListener('visibilitychange', revenir) } }
    document.addEventListener('visibilitychange', revenir)
    return () => document.removeEventListener('visibilitychange', revenir)
  }, [])
  return (
    <div className="mx-auto w-full max-w-[27rem] font-mono font-semibold text-[#242225]">
      <div aria-hidden className="relative z-[2] h-20 rounded-2xl border border-[#c5c3c6] bg-[linear-gradient(180deg,#efedf0,#a09fa1_5%,#f2f1f1_12%,#c9c8ca_26%,#99999d_56%,#b4b3b6_90%,#8d8b8e)] shadow-[0_3px_3px_#0005,0_16px_27px_#09020d40,inset_0_0_0_5px_#ffffff38,inset_0_1px_2px_2px_#fff9]">
        <div className="absolute inset-x-[8%] top-[38px] h-[7px] rounded-lg bg-[#17151a] shadow-[0_-2px_2px_#0005,0_2px_1px_#fff9,inset_0_2px_2px_#000]" />
        <span className="absolute right-[4%] top-[39px] size-1.5 rounded-full bg-[#c9e6bb] shadow-[0_0_5px_#d8f8c3]" />
      </div>
      <div className="relative z-[3] mx-auto -mt-[37px] w-[85%] overflow-hidden pb-4 drop-shadow-[0_13px_10px_#0e05184d]">
        <article key={tirage} aria-label="Reçu" className="recu bg-[linear-gradient(180deg,#a8a7a5,#e4e3df_9px,#fdfcf8_35px,#faf9f5_70%,#f0efeb)] px-5 pb-8 pt-6">
          <h2 className="text-center text-[2.1rem] leading-none">{enseigne}</h2>
          <p className="mt-1.5 text-center text-sm">{mention}</p>
          <p className="mt-4 border-y-2 border-dotted border-[#777] py-2 text-center text-sm">{date}</p>
          <ul className="py-2">
            {articles.map(({ nom, detail, quantite, prix }) => (
              <li key={nom + detail} className="flex items-start gap-3 py-1.5 text-sm leading-snug">
                <span className="w-6 shrink-0 tabular-nums">{quantite}×</span>
                <span className="min-w-0 flex-1 break-words">{nom}{detail && <span className="block text-[.8rem] font-normal text-[#5f5957]">{detail}</span>}</span>
                <span className="shrink-0 tabular-nums">{francs(prix * quantite)}</span>
              </li>
            ))}
          </ul>
          <dl className="border-t-2 border-dotted border-[#777] pt-2 text-sm">
            {resume.map(([nom, valeur]) => <div key={nom} className="flex justify-between gap-3 py-1"><dt>{nom}</dt><dd className="text-right tabular-nums">{valeur}</dd></div>)}
            <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-[#b7b2ac] pt-3 text-2xl"><dt>Total</dt><dd className="tabular-nums">{total}</dd></div>
          </dl>
          <button className="bouton-plein mt-4 w-full rounded-lg font-sans">{action}</button>
          <div role="status" className="text-center text-sm">
            <strong className="tampon mx-auto mt-5 table rounded border-[3px] border-current px-3 py-1 font-sans text-xl font-extrabold text-persil-vif">{tampon.mot}</strong><span className="mt-3 block">{tampon.texte}</span>
          </div>
        </article>
      </div>
      <button type="button" onClick={() => setTirage(n => n + 1)} className="mx-auto flex min-h-11 items-center gap-2 px-4 font-sans text-creme underline-offset-4 hover:underline"><RotateCcw aria-hidden className="size-4" />Réimprimer</button>
    </div>
  )
}
