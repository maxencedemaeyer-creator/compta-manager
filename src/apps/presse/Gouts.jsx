import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { useGouts } from './acces.js'
import { ajouterGout, goutsActuels, retirerGout } from './gouts.js'

// =============================================================
//  MES GOÛTS : le filtre personnel, à voir et à corriger ici.
//  Le tri du matin et l'onglet Concerts lisent cette liste.
// =============================================================
export function Categorie({ c, ajouter, retirer }) {
  const [texte, setTexte] = useState('')
  const envoyer = (e) => {
    e.preventDefault()
    if (!texte.trim()) return
    ajouter(c.id, texte)
    setTexte('')
  }
  return (
    <section className="mt-6">
      <h2 className="presse-titre text-[17px] font-semibold text-black">{c.nom}</h2>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {c.elements.map((e) => (
          <li key={e} className={`flex min-h-10 items-center rounded-2xl border-2 border-neutral-200 pl-3 text-[14px] font-medium leading-snug text-black ${c.ferme ? 'pr-3' : ''}`}>
            {e}
            {!c.ferme && <button type="button" onClick={() => retirer(c.id, e)} aria-label={`Retirer ${e}`} className="flex h-10 w-9 shrink-0 items-center justify-center text-neutral-600 hover:text-black"><X className="h-4 w-4" /></button>}
          </li>
        ))}
      </ul>
      {!c.ferme && (
        <form onSubmit={envoyer} className="mt-2 flex gap-2">
          <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={60} placeholder={c.exemple} aria-label={`Ajouter dans ${c.nom}`} className="h-11 min-w-0 flex-1 rounded-xl border-2 border-neutral-200 px-3 text-base text-black placeholder:text-neutral-500" />
          <button type="submit" aria-label="Ajouter" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black text-white"><Plus className="h-5 w-5" /></button>
        </form>
      )}
    </section>
  )
}

export default function Gouts() {
  const { gouts, etat, enregistrer, erreur } = useGouts()
  if (etat !== 'prete') return <p className="px-6 py-20 text-center text-lg text-neutral-700" role="status">{etat === 'erreur' ? 'Tes goûts n’ont pas pu être chargés. Vérifie ta connexion et rouvre l’écran.' : 'Ouverture de tes goûts…'}</p>
  return (
    <main className="mx-auto max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <h1 className="presse-titre mt-4 text-xl font-semibold text-black">Mes goûts</h1>
      <p className="mt-1 text-[15px] leading-snug text-neutral-700">Ajoute ou retire un sujet : le condensé du lendemain matin en tient compte.</p>
      {erreur && <p role="alert" className="mt-3 text-[15px] font-semibold text-red-700">Le changement n’a pas pu être enregistré. Réessaie.</p>}
      {goutsActuels(gouts).filter((c) => c.id !== 'vus').map((c) => <Categorie key={c.id} c={c} ajouter={(id, t) => enregistrer(ajouterGout(gouts, id, t))} retirer={(id, t) => enregistrer(retirerGout(gouts, id, t))} />)}
    </main>
  )
}
