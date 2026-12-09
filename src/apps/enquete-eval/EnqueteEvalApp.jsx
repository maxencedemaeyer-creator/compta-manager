import { lazy, Suspense } from 'react'
import { Link, Navigate, Route, Routes } from 'react-router-dom'
import { BarChart3, Users } from 'lucide-react'
import '@fontsource/lexend/latin-400.css'
import '@fontsource/lexend/latin-600.css'
import '@fontsource/lexend/latin-800.css'

// =============================================================
//  ENQUÊTE ÉVAL : le stress des élèves face aux évaluations (P5-P6).
//  Un accès ÉLÈVE (quiz visuel) et un accès ENSEIGNANT (code dans reglages.js).
//
//  Pour la brancher sur un site : une seule route
//    <Route path="/enquete-eval/*" element={<EnqueteEvalApp base="/enquete-eval" retour="/" />} />
//  `baseEleve` = adresse PUBLIQUE du quiz élève si l'appli est rangée dans un espace protégé (défaut : base).
//  `sansCode` = ne pas demander le code enseignant (déjà protégé par le site).
//  Voir README.md (dépendances, collections Firestore, export vers un autre site).
// =============================================================
const Eleve = lazy(() => import('./Eleve.jsx'))
const Enseignant = lazy(() => import('./Enseignant.jsx'))

function Accueil({ base, baseEleve, retour }) {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-gradient-to-b from-sky-50 to-amber-50 p-5 font-['Lexend',system-ui,sans-serif]">
      <div className="w-full max-w-md text-center">
        <div className="text-6xl">📝</div>
        <h1 className="mt-2 text-3xl font-extrabold text-sky-800">Enquête évaluations</h1>
        <p className="mt-1 text-slate-600">Comment on se sent avant une évaluation ?</p>
        <div className="mt-6 grid gap-3">
          <Link to={`${baseEleve === base ? base : baseEleve}/eleve`} className="flex items-center justify-center gap-3 rounded-3xl bg-sky-600 py-5 text-xl font-bold text-white shadow-md"><Users />Je suis élève</Link>
          <Link to={`${base}/enseignant`} className="flex items-center justify-center gap-3 rounded-3xl bg-white py-4 text-lg font-semibold text-slate-700 shadow"><BarChart3 />Espace enseignant</Link>
        </div>
        {retour && <Link to={retour} className="mt-6 inline-block text-xs text-slate-400">← Retour</Link>}
      </div>
    </div>
  )
}

const fond = <div style={{ minHeight: '100dvh', background: '#f0f9ff' }} />

export default function EnqueteEvalApp({ base = '/enquete-eval', retour = '/', baseEleve = base, sansCode = false }) {
  return (
    <Suspense fallback={fond}>
      <Routes>
        <Route index element={<Accueil base={base} baseEleve={baseEleve} retour={retour} />} />
        <Route path="eleve" element={<Eleve base={base} retour={base} />} />
        <Route path="enseignant" element={<Enseignant base={base} baseEleve={baseEleve} sansCode={sansCode} retour={base} />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </Suspense>
  )
}
