import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import { RUBRIQUES } from './reglages.js'
import { decalerJour, hier, jourEnLettres } from './dates.js'
import { useEdition } from './acces.js'

// =============================================================
//  REVUE DE PRESSE : le condensé de la veille, une phrase par info.
//  Une seule route :
//    <Route path="/presse/*" element={<PresseApp retour="/" />} />
//  Voir README.md (sources, serveur, export vers un autre site).
// =============================================================
const COULEURS = { belgique: '#b45309', monde: '#1d4ed8', trail: '#15803d', sport: '#be123c' }

function Info({ info }) {
  const principal = info.sources[0]
  return (
    <li className="border-b border-stone-200 py-3 last:border-0">
      <a href={principal?.lien} target="_blank" rel="noopener noreferrer" className={`block text-[17px] leading-snug text-stone-900 hover:underline ${info.importance === 3 ? 'font-semibold' : ''}`}>
        {info.rumeur && <span className="mr-2 rounded bg-amber-200 px-1.5 py-0.5 align-middle text-xs font-semibold text-amber-950">Rumeur</span>}
        {info.phrase}
      </a>
      <p className="mt-1 flex flex-wrap gap-x-3 text-sm text-stone-600">
        {info.sources.map((s) => (
          <a key={s.lien} href={s.lien} target="_blank" rel="noopener noreferrer" className="py-1 underline decoration-stone-300 underline-offset-2">{s.media}</a>
        ))}
      </p>
    </li>
  )
}

function Reste({ articles }) {
  const [ouvert, setOuvert] = useState(false)
  if (!articles?.length) return null
  return (
    <section className="mt-8 border-t-2 border-stone-900 pt-3">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} className="flex min-h-11 w-full items-center justify-between text-left font-semibold text-stone-900">
        Voir tout le reste ({articles.length})
        <ChevronDown className={`h-5 w-5 transition-transform ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {ouvert && RUBRIQUES.map((r) => {
        const liste = articles.filter((a) => a.rubrique === r.id)
        return liste.length > 0 && (
          <div key={r.id} className="mt-4">
            <h3 className="font-semibold" style={{ color: COULEURS[r.id] }}>{r.nom}</h3>
            <ul>
              {liste.map((a) => (
                <li key={a.lien} className="border-b border-stone-200 py-2 text-[15px] leading-snug">
                  <a href={a.lien} target="_blank" rel="noopener noreferrer" className="text-stone-800 hover:underline">{a.titre}</a>
                  <span className="text-stone-600"> · {a.media}</span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

function Message({ children, bouton, action }) {
  return (
    <div className="py-16 text-center text-stone-700" role="status">
      <p>{children}</p>
      {bouton && (
        <button type="button" onClick={action} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg bg-stone-900 px-4 font-semibold text-white">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />{bouton}
        </button>
      )}
    </div>
  )
}

export default function PresseApp({ retour = '/' }) {
  const [dernier, setDernier] = useState(() => hier())
  const [jour, setJour] = useState(dernier)
  const { edition, etat, recharger } = useEdition(jour)

  // Appli gardée ouverte en arrière-plan : au retour le lendemain, on passe au nouveau condensé
  useEffect(() => {
    const verifier = () => {
      const h = hier()
      if (document.visibilityState !== 'visible' || h === dernier) return
      setDernier(h)
      setJour(h)
    }
    document.addEventListener('visibilitychange', verifier)
    return () => document.removeEventListener('visibilitychange', verifier)
  }, [dernier])

  const fleche = 'flex h-11 w-11 items-center justify-center rounded-lg text-stone-800 hover:bg-stone-200 disabled:opacity-25'
  return (
    <div className="min-h-[100dvh] bg-[#faf7f0] text-stone-900">
      <div className="mx-auto max-w-2xl px-4 pb-16 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link to={retour} aria-label="Retour à l’accueil" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-stone-200"><ArrowLeft className="h-5 w-5" /></Link>
        <header className="border-b-4 border-double border-stone-900 pb-2 text-center">
          <h1 className="font-display text-4xl font-semibold tracking-tight">Revue de presse</h1>
          <div className="mt-1 flex items-center justify-between">
            <button type="button" className={fleche} aria-label="Jour précédent" onClick={() => setJour(decalerJour(jour, -1))}><ChevronLeft /></button>
            <p className="first-letter:uppercase">{jourEnLettres(jour)}</p>
            <button type="button" className={fleche} aria-label="Jour suivant" disabled={jour >= dernier} onClick={() => setJour(decalerJour(jour, 1))}><ChevronRight /></button>
          </div>
        </header>

        {etat === 'chargement' && <Message>Ouverture du condensé…</Message>}
        {etat === 'preparation' && <Message>Je prépare le condensé d’hier. Ça peut prendre une minute.</Message>}
        {etat === 'absente' && (jour === dernier
          ? <Message bouton="Réessayer" action={recharger}>Aucun article trouvé pour cette journée.</Message>
          : <Message>Pas de condensé pour cette journée.</Message>)}
        {etat === 'erreur' && <Message bouton="Réessayer" action={recharger}>Le condensé n’a pas pu être chargé.</Message>}

        {etat === 'prete' && (
          <main>
            {edition.mode === 'titres' && <p className="mt-4 rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-950">L’IA n’a pas résumé cette journée : voici les titres des articles.</p>}
            {RUBRIQUES.map((r) => {
              const infos = edition.infos.filter((i) => i.rubrique === r.id)
              return infos.length > 0 && (
                <section key={r.id} className="mt-7">
                  <h2 className="font-display text-2xl font-semibold" style={{ color: COULEURS[r.id] }}>{r.nom}</h2>
                  <ul>{infos.map((i, n) => <Info key={n} info={i} />)}</ul>
                </section>
              )
            })}
            <Reste key={jour} articles={edition.reste} />
          </main>
        )}
      </div>
    </div>
  )
}
