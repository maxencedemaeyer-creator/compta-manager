import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Accueil from './Accueil.jsx'
import '@fontsource/chewy/latin-400.css'
import '@fontsource/lexend/latin-400.css'
import '@fontsource/lexend/latin-600.css'
import '@fontsource/lexend/latin-800.css'
import './mathematics.css'

// =============================================================
//  MATHÉMATICS : l'appli de maths (primaire et début du secondaire).
//  Une page d'accueil + des sous-applis rangées par catégorie
//  (Nombres, Géométrie, Grandeurs, Autres : voir catalogue.js).
//
//  Pour la brancher sur un site : une seule route
//    <Route path="/mathematics/*" element={<MathematicsApp base="/mathematics" retour="/" />} />
//  `base`   = l'adresse de Mathématics (celle de la route, sans le /*),
//  `retour` = où ramène la flèche de la page d'accueil.
//
//  Chaque sous-appli est chargée seulement quand on l'ouvre.
// =============================================================
const AbaquesApp = lazy(() => import('./abaques/AbaquesApp.jsx'))
const SolidesFiguresApp = lazy(() => import('./solides-figures/SolidesFiguresApp.jsx'))

const fond = <div style={{ minHeight: '100dvh', background: '#f6f8ff' }} />

export default function MathematicsApp({ base = '/mathematics', retour = '/' }) {
  return (
    <Suspense fallback={fond}>
      <Routes>
        <Route index element={<Accueil base={base} retour={retour} />} />
        <Route path="abaques/:page?" element={<AbaquesApp retour={base} base={`${base}/abaques`} />} />
        <Route path="solides-figures/:vue?" element={<SolidesFiguresApp retour={base} base={`${base}/solides-figures`} />} />
        <Route path="*" element={<Navigate to={base} replace />} />
      </Routes>
    </Suspense>
  )
}
