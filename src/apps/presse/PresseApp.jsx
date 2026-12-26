import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ChevronDown, RefreshCw } from 'lucide-react'
import '@fontsource/bricolage-grotesque/latin-600.css'
import '@fontsource/bricolage-grotesque/latin-800.css'
import './presse.css'
import { RUBRIQUES } from './reglages.js'
import { decalerJour, hier, jourCourt, jourEnLettres } from './dates.js'
import { useEdition } from './acces.js'
import { choisirUne } from './selection.js'
import Visuel, { degrade, neon } from './Visuel.jsx'

// =============================================================
//  REVUE DE PRESSE : le condensé de la veille, une phrase par info.
//  Une seule route :
//    <Route path="/presse/*" element={<PresseApp retour="/" />} />
//  Voir README.md (sources, serveur, export vers un autre site).
// =============================================================
const JOURS_VISIBLES = 7

// Habillage néon d'un bouton choisi (voir presse.css)
const styleActif = (rubrique) => ({ '--neon': degrade(rubrique), '--lueur': neon(rubrique)[1] })
const Pastille = ({ rubrique }) => <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: degrade(rubrique) }} />

const Rumeur = () => <span className="rounded-md bg-amber-300 px-1.5 py-0.5 text-xs font-bold text-amber-950">Rumeur</span>
const medias = (info) => info.sources.map((s) => s.media).join(', ')

function Jours({ dernier, jour, choisir }) {
  const jours = Array.from({ length: JOURS_VISIBLES }, (_, i) => decalerJour(dernier, i - JOURS_VISIBLES + 1))
  return (
    <div className="mx-auto grid max-w-md grid-cols-7 gap-1 px-4" role="group" aria-label="Choisir le jour">
      {jours.map((j) => {
        const { nom, numero } = jourCourt(j)
        const actif = j === jour
        return (
          <button key={j} type="button" onClick={() => choisir(j)} aria-pressed={actif} aria-label={jourEnLettres(j)} style={actif ? styleActif('monde') : undefined} className={`flex h-14 flex-col items-center justify-center rounded-2xl ${actif ? 'presse-actif text-black' : 'text-neutral-600 hover:bg-neutral-100'}`}>
            <span className="text-xs">{nom}</span>
            <span className="presse-titre text-lg font-semibold leading-tight">{numero}</span>
          </button>
        )
      })}
    </div>
  )
}

function CarteUne({ info, rang }) {
  return (
    <a href={info.sources[0]?.lien} target="_blank" rel="noopener noreferrer" className="presse-carte presse-entree block w-[82vw] max-w-[21rem] shrink-0 snap-center" style={{ animationDelay: `${rang * 60}ms` }}>
      <div className="rounded-[1.75rem]" style={{ boxShadow: `0 14px 32px -14px ${neon(info.rubrique)[1]}` }}>
        <Visuel image={info.image} rubrique={info.rubrique} cle={info.phrase} prioritaire={rang < 2} className="aspect-[4/3] rounded-[1.75rem]" />
      </div>
      <p className="presse-titre mt-5 text-[1.4rem] font-semibold leading-[1.2] text-black">{info.rumeur && <><Rumeur />{' '}</>}{info.phrase}</p>
      <p className="mt-2 truncate text-sm text-neutral-600">{medias(info)}</p>
    </a>
  )
}

function Ligne({ info }) {
  return (
    <li className="border-b border-neutral-200 last:border-0">
      <a href={info.sources[0]?.lien} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-4 py-4">
        <span className="min-w-0 flex-1">
          <span className="block text-[17px] font-medium leading-snug text-black group-hover:underline">{info.rumeur && <><Rumeur />{' '}</>}{info.phrase}</span>
          <span className="mt-1 block truncate text-sm text-neutral-600">{medias(info)}</span>
        </span>
        {info.image && <Visuel image={info.image} rubrique={info.rubrique} cle={info.phrase} className="h-16 w-16 shrink-0 rounded-2xl" />}
      </a>
    </li>
  )
}

function Reste({ articles }) {
  const [ouvert, setOuvert] = useState(false)
  if (!articles.length) return null
  return (
    <section className="mt-8">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} className="flex min-h-14 w-full items-center justify-between rounded-2xl bg-neutral-100 px-5 text-left font-semibold text-black hover:bg-neutral-200">
        Voir tout le reste ({articles.length})
        <ChevronDown className={`h-5 w-5 transition-transform ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {ouvert && (
        <ul className="mt-2">
          {articles.map((a) => (
            <li key={a.lien} className="border-b border-neutral-200 last:border-0">
              <a href={a.lien} target="_blank" rel="noopener noreferrer" className="flex gap-3 py-3 text-[15px] leading-snug text-neutral-800 hover:underline">
                <span className="mt-1.5"><Pastille rubrique={a.rubrique} /></span>
                <span>{a.titre} <span className="text-neutral-600">{a.media}</span></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Message({ children, action }) {
  return (
    <div className="px-6 py-20 text-center text-neutral-700" role="status">
      <p className="text-lg">{children}</p>
      {action && (
        <button type="button" onClick={action} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-black px-6 font-semibold text-white">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />Réessayer
        </button>
      )}
    </div>
  )
}

function Edition({ edition }) {
  const [rubrique, setRubrique] = useState(null) // null = tout
  const feuille = useRef(null)
  const une = useMemo(() => choisirUne(edition.infos), [edition])
  // « Tout » : sans répéter la une. Dans un onglet : toutes les infos de la rubrique.
  const infos = rubrique ? edition.infos.filter((i) => i.rubrique === rubrique) : edition.infos.filter((i) => !une.includes(i))
  const reste = (edition.reste || []).filter((a) => !rubrique || a.rubrique === rubrique)
  const onglets = [{ id: null, nom: 'Tout' }, ...RUBRIQUES.filter((r) => edition.infos.some((i) => i.rubrique === r.id))]

  function choisir(id) {
    setRubrique(id)
    if (feuille.current?.getBoundingClientRect().top < 0) feuille.current.scrollIntoView()
  }

  return (
    <main>
      <h2 className="sr-only">À la une</h2>
      <div className="presse-defile mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-[9vw] pb-6 md:px-8">
        {une.map((i, n) => <CarteUne key={i.sources[0]?.lien || n} info={i} rang={n} />)}
      </div>
      <div ref={feuille} className="min-h-[70dvh] pb-[max(4rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 bg-white/95 pt-[env(safe-area-inset-top)]">
          <div className="presse-defile mx-auto flex max-w-2xl gap-2 overflow-x-auto px-5 py-4" role="group" aria-label="Rubriques">
            {onglets.map((o) => {
              const actif = o.id === rubrique
              return (
                <button key={o.nom} type="button" aria-pressed={actif} onClick={() => choisir(o.id)} style={actif ? styleActif(o.id) : undefined} className={`flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[15px] font-semibold ${actif ? 'presse-actif text-black' : 'border-2 border-neutral-200 text-neutral-700 hover:border-neutral-400'}`}>
                  {o.id && <Pastille rubrique={o.id} />}{o.court || o.nom}
                </button>
              )
            })}
          </div>
        </div>
        <div className="mx-auto max-w-2xl px-5">
          {edition.mode === 'titres' && <p className="mb-2 text-sm text-neutral-600">Titres d’origine, pas encore résumés.</p>}
          {RUBRIQUES.map((r) => {
            const liste = infos.filter((i) => i.rubrique === r.id)
            return liste.length > 0 && (
              <section key={r.id} className="pb-4 pt-3">
                <h3 className="presse-titre flex items-center gap-2.5 text-2xl font-extrabold text-black"><Pastille rubrique={r.id} />{r.nom}</h3>
                <ul>{liste.map((i, n) => <Ligne key={i.sources[0]?.lien || n} info={i} />)}</ul>
              </section>
            )
          })}
          <Reste articles={reste} />
        </div>
      </div>
    </main>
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

  const nb = etat === 'prete' ? edition.infos.length : 0
  return (
    <div className="min-h-[100dvh] bg-white text-black">
      <header className="pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-3">
          <Link to={retour} aria-label="Retour à l’accueil" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-neutral-100"><ArrowLeft className="h-5 w-5" /></Link>
          <div className="min-w-0">
            <h1 className="presse-titre text-2xl font-extrabold leading-tight">{jour === dernier ? 'Hier en bref' : 'Ce jour-là en bref'}</h1>
            <p className="truncate text-sm text-neutral-600"><span className="inline-block first-letter:uppercase">{jourEnLettres(jour)}</span>{nb > 0 && `, ${nb} infos`}</p>
          </div>
        </div>
        <div className="mt-4"><Jours dernier={dernier} jour={jour} choisir={setJour} /></div>
      </header>

      {etat === 'chargement' && <Message>Ouverture du condensé…</Message>}
      {etat === 'preparation' && <Message>Je prépare le condensé d’hier. Ça peut prendre une minute.</Message>}
      {etat === 'absente' && <Message action={jour === dernier ? recharger : undefined}>{jour === dernier ? 'Aucun article trouvé pour cette journée.' : 'Pas de condensé pour cette journée.'}</Message>}
      {etat === 'erreur' && <Message action={recharger}>Le condensé n’a pas pu être chargé.</Message>}
      {etat === 'prete' && <Edition key={jour} edition={edition} />}
    </div>
  )
}
