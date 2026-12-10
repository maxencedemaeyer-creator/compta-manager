import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { usePin } from '../../context/PinContext.jsx'
import { trouverProfil } from '../../config/profils.js'
import DepensesView from './depenses/DepensesView.jsx'
import RevenusView from './revenus/RevenusView.jsx'
import BalanceView from './balance/BalanceView.jsx'
import AnalyseView from './analyse/AnalyseView.jsx'
import BoutonExport from './commun/BoutonExport.jsx'

// =============================================================
//  Compta Maison : les finances de la maison, partagées entre
//  Maxence et Julie. Trois volets interconnectés :
//    /<profil>/maison/depenses   Dépenses et frais   (fait)
//    /<profil>/maison/revenus    Revenus (« Qui gagne »)  (fait)
//    /<profil>/maison/balance    Balance / équilibre  (revenus − dépenses)
//    /<profil>/maison/analyse    Analyse : le « conseiller » (consultatif, rien à encoder)
//  /<profil>/maison/depenses/<id> et /revenus/<id> = page d'un poste / d'un revenu.
// =============================================================

export const VOLETS = [
  { id: 'depenses', nom: 'Dépenses' },
  { id: 'revenus', nom: 'Revenus' },
  { id: 'balance', nom: 'Balance' },
  { id: 'analyse', nom: 'Analyse', special: true }, // le conseiller : police et style à part
]

export default function MaisonView() {
  const { profilId } = usePin()
  const { section, posteId } = useParams()
  const profil = trouverProfil(profilId)
  const base = `/${profilId}/maison`

  if (!section) return <Navigate to={`${base}/depenses`} replace />
  // anciennes adresses : /maison/<id du poste> → /maison/depenses/<id du poste>
  if (!VOLETS.some((v) => v.id === section)) return <Navigate to={`${base}/depenses/${section}`} replace />

  // Page d'un poste : plein écran, sans l'en-tête des volets
  const pagePoste = (section === 'depenses' || section === 'revenus') && posteId

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8 md:max-w-6xl lg:px-8">
        {!pagePoste && (
          <>
            <Link to={`/${profilId}`} className="inline-flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-900">
              <ArrowLeft size={16} />
              {profil?.nom}
            </Link>
            <header className="mt-3 flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Compta Maison</h1>
                <p className="mt-0.5 text-sm text-slate-500">Maxence & Julie</p>
              </div>
              <BoutonExport />
            </header>
            <nav className="mb-5 mt-3 flex border-b border-slate-200 md:mb-6" aria-label="Volets">
              {VOLETS.map((v) => (
                <Link
                  key={v.id}
                  to={`${base}/${v.id}`}
                  aria-current={section === v.id ? 'page' : undefined}
                  className={v.special
                    ? `-mb-px inline-flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-2 font-display text-[15px] font-semibold italic tracking-tight transition-colors md:ml-auto md:flex-none md:px-6 ${
                      section === v.id ? 'border-violet-700 text-violet-800' : 'border-transparent text-violet-600 hover:text-violet-800'
                    }`
                    : `-mb-px flex-1 border-b-2 px-3 py-2.5 md:flex-none md:px-8 text-center text-sm font-semibold transition-colors ${
                      section === v.id ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                >
                  {v.special && <Sparkles size={15} className="shrink-0" />}
                  {v.nom}
                </Link>
              ))}
            </nav>
          </>
        )}

        {section === 'depenses' && <DepensesView posteId={posteId} />}
        {section === 'revenus' && <RevenusView posteId={posteId} />}
        {section === 'balance' && <BalanceView />}
        {section === 'analyse' && <AnalyseView />}
      </div>
    </div>
  )
}
