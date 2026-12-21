import { Route, Routes, useLocation, useParams } from 'react-router-dom'
import '@fontsource/unbounded/500.css'
import '@fontsource/unbounded/700.css'
import '@fontsource/unbounded/900.css'
import '@fontsource/space-grotesk/latin-400.css'
import '@fontsource/space-grotesk/latin-500.css'
import '@fontsource/space-grotesk/latin-600.css'
import '@fontsource/space-grotesk/latin-700.css'
import './party.css'
import Decor from './Decor.jsx'
import Editeur from './Editeur.jsx'
import Joueur from './Joueur.jsx'
import { Accueil, AideEcran, EcranProjection, EnTete, Pilotage } from './Regie.jsx'

// =============================================================
//  CHRISTMAS PARTY : quiz de Noël multijoueur (télé + téléphones).
//  Deux points d'entrée :
//   • <PartyAdmin base="/maxence/christmas-party" retour="/maxence" />  (protégé : régie, questions, écran TV)
//   • <PartyPublic />  sur /party/*  (invités : /party/<CODE> ; télé : /party/tv)
//  Voir README.md.
// =============================================================

function CadreAdmin({ base, retour, children }) {
  const { pathname } = useLocation()
  const actif = pathname.includes('/questions') ? 'questions' : pathname.includes('/aide-ecran') ? 'ecran' : 'parties'
  return (
    <div className="party min-h-screen relative">
      <div className="fixed inset-0"><Decor flocons={0} intensite={0.7} /></div>
      <div className="relative">
        <EnTete base={base} retour={retour} actif={actif} />
        {children}
      </div>
    </div>
  )
}

export function PartyAdmin({ base, retour }) {
  const cadre = (el) => <CadreAdmin base={base} retour={retour}>{el}</CadreAdmin>
  return (
    <Routes>
      <Route index element={cadre(<Accueil base={base} retour={retour} />)} />
      <Route path="questions" element={cadre(<Editeur />)} />
      <Route path="aide-ecran" element={cadre(<AideEcran base={base} />)} />
      <Route path="partie/:code" element={cadre(<Pilotage base={base} />)} />
      <Route path="ecran" element={<div className="party"><EcranProjection /></div>} />
      <Route path="*" element={cadre(<Accueil base={base} retour={retour} />)} />
    </Routes>
  )
}

function TvCode() {
  const { code } = useParams()
  return <div className="party"><EcranProjection code={code.toUpperCase()} /></div>
}

export function PartyPublic() {
  return (
    <Routes>
      <Route path="tv" element={<div className="party"><EcranProjection /></div>} />
      <Route path="tv/:code" element={<TvCode />} />
      <Route path=":code" element={<Joueur />} />
      <Route path="*" element={<Joueur />} />
    </Routes>
  )
}

export default PartyAdmin
