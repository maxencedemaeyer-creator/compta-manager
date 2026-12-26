import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, SlidersHorizontal } from 'lucide-react'
import '@fontsource/bricolage-grotesque/latin-600.css'
import './concerts.css'
import Categorie from './Categorie.jsx'
import Concerts from './Concerts.jsx'
import { useGouts } from './acces.js'
import { ajouterGout, goutsActuels, retirerGout } from './gouts.js'

// =============================================================
//  CONCERTS : les concerts en Belgique, triés selon mes goûts.
//  Une seule route :
//    <Route path="/concerts/*" element={<ConcertsApp retour="/" />} />
//  Voir README.md (sources, serveur, export vers un autre site).
// =============================================================
const TITRES = { vus: 'Déjà vus', gouts: 'Mes artistes' }

function Listes({ seulement }) {
  const { gouts, etat, enregistrer, erreur } = useGouts()
  if (etat !== 'prete') return <p className="px-6 py-20 text-center text-lg text-neutral-700" role="status">{etat === 'erreur' ? 'Tes artistes n’ont pas pu être chargés. Vérifie ta connexion et rouvre l’appli.' : 'Ouverture de tes artistes…'}</p>
  return (
    <main className="mx-auto max-w-2xl px-4 pb-[max(4rem,env(safe-area-inset-bottom))]">
      {erreur && <p role="alert" className="mt-3 text-[15px] font-semibold text-red-700">Le changement n’a pas pu être enregistré. Réessaie.</p>}
      {goutsActuels(gouts).filter((c) => (seulement ? c.id === seulement : c.id !== 'vus')).map((c) => <Categorie key={c.id} c={c} ajouter={(id, t) => enregistrer(ajouterGout(gouts, id, t))} retirer={(id, t) => enregistrer(retirerGout(gouts, id, t))} />)}
    </main>
  )
}

export default function ConcertsApp({ retour = '/' }) {
  const [params, setParams] = useSearchParams()
  const vue = Object.hasOwn(TITRES, params.get('vue')) ? params.get('vue') : null
  const rond = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-neutral-100'
  return (
    <div className="min-h-[100dvh] bg-white text-black">
      <header className="pt-[max(0.25rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-2xl items-center gap-1 px-2 py-1">
          {vue
            ? <button type="button" onClick={() => setParams({}, { replace: true })} aria-label="Retour aux concerts" className={rond}><ArrowLeft className="h-5 w-5" /></button>
            : <Link to={retour} aria-label="Retour à l’accueil" className={rond}><ArrowLeft className="h-5 w-5" /></Link>}
          <h1 className="concerts-titre min-w-0 flex-1 text-xl font-semibold">{vue ? TITRES[vue] : 'Concerts'}</h1>
          {!vue && <button type="button" aria-label="Mes artistes" onClick={() => setParams({ vue: 'gouts' }, { replace: true })} className={rond}><SlidersHorizontal className="h-5 w-5" /></button>}
        </div>
      </header>
      {vue ? <Listes seulement={vue === 'vus' ? 'vus' : null} /> : <Concerts ouvrirVus={() => setParams({ vue: 'vus' }, { replace: true })} />}
    </div>
  )
}
