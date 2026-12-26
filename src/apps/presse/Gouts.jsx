import Categorie from '../concerts/Categorie.jsx'
import { useGouts } from './acces.js'
import { ajouterGout, goutsActuels, retirerGout } from './gouts.js'

// =============================================================
//  MES GOÛTS : le filtre personnel, à voir et à corriger ici.
//  Artistes refusés et déjà vus : dans l'appli Concerts.
// =============================================================
export default function Gouts() {
  const { gouts, etat, enregistrer, erreur } = useGouts()
  if (etat !== 'prete') return <p className="px-6 py-20 text-center text-lg text-neutral-700" role="status">{etat === 'erreur' ? 'Tes goûts n’ont pas pu être chargés. Vérifie ta connexion et rouvre l’écran.' : 'Ouverture de tes goûts…'}</p>
  return (
    <main className="mx-auto max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
      <h1 className="presse-titre mt-4 text-xl font-semibold text-black">Mes goûts</h1>
      <p className="mt-1 text-[15px] leading-snug text-neutral-700">Ajoute ou retire un sujet : le condensé du lendemain matin en tient compte.</p>
      {erreur && <p role="alert" className="mt-3 text-[15px] font-semibold text-red-700">Le changement n’a pas pu être enregistré. Réessaie.</p>}
      {goutsActuels(gouts).filter((c) => !c.ailleurs).map((c) => <Categorie key={c.id} c={c} ajouter={(id, t) => enregistrer(ajouterGout(gouts, id, t))} retirer={(id, t) => enregistrer(retirerGout(gouts, id, t))} />)}
    </main>
  )
}
