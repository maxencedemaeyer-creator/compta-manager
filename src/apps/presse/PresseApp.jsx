import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight, ChevronDown, RefreshCw, SlidersHorizontal } from 'lucide-react'
import '@fontsource/bricolage-grotesque/latin-600.css'
import '@fontsource/bricolage-grotesque/latin-800.css'
import './presse.css'
import { RUBRIQUES } from './reglages.js'
import { decalerJour, hier, jourCourt, jourEnLettres } from './dates.js'
import { estPolitique } from './politique.js'
import { useEdition } from './acces.js'
import { choisirUne } from './selection.js'
import Calendrier from './Calendrier.jsx'
import Concerts from './Concerts.jsx'
import Gouts from './Gouts.jsx'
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


// Un petit bouton par média, à la fin de la phrase : ouvre le vrai article
const Sources = ({ info }) => info.sources.map((s) => (
  <Fragment key={s.lien}>{' '}<a href={s.lien} target="_blank" rel="noopener noreferrer" aria-label={`Lire l’article : ${s.media}`} className="relative mr-0.5 inline-flex max-w-[11rem] items-center gap-0.5 rounded-full border border-neutral-300 px-2 py-0.5 align-middle font-sans text-xs font-medium leading-4 tracking-normal text-neutral-700 after:absolute after:-inset-x-0.5 after:-inset-y-2 hover:border-black hover:text-black">
    <span className="truncate">{s.media}</span><ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
  </a></Fragment>
))

function Jours({ dernier, jour, choisir }) {
  const jours = Array.from({ length: JOURS_VISIBLES }, (_, i) => decalerJour(dernier, i - JOURS_VISIBLES + 1))
  return (
    <div className="mx-auto grid max-w-md grid-cols-7 gap-1 px-4" role="group" aria-label="Choisir le jour">
      {jours.map((j) => {
        const { nom, numero } = jourCourt(j)
        const actif = j === jour
        return (
          <button key={j} type="button" onClick={() => choisir(j)} aria-pressed={actif} aria-label={jourEnLettres(j)} style={actif ? styleActif('monde') : undefined} className={`flex h-11 flex-col items-center justify-center rounded-xl ${actif ? 'presse-actif text-black' : 'text-neutral-600 hover:bg-neutral-100'}`}>
            <span className="text-[11px] leading-none">{nom}</span>
            <span className="presse-titre mt-0.5 text-[15px] font-semibold leading-none">{numero}</span>
          </button>
        )
      })}
    </div>
  )
}

function CarteUne({ info, rang }) {
  return (
    <article className="presse-entree w-[62vw] max-w-[16rem] shrink-0 snap-start" style={{ animationDelay: `${rang * 60}ms` }}>
      <div className="rounded-2xl" style={{ boxShadow: `0 10px 22px -12px ${neon(info.rubrique)[1]}` }}>
        <Visuel image={info.image} rubrique={info.rubrique} cle={info.phrase} prioritaire={rang < 2} className="aspect-[16/9] rounded-2xl" />
      </div>
      <p className="presse-titre mt-3 text-[17px] font-semibold leading-[1.3] text-black">{info.phrase}<Sources info={info} /></p>
    </article>
  )
}

function Ligne({ info }) {
  return (
    <li className="flex items-center gap-3 border-b border-neutral-200 py-2.5 last:border-0">
      <Visuel image={info.image} rubrique={info.rubrique} cle={info.phrase} className="h-11 w-11 shrink-0 rounded-xl" />
      <p className="min-w-0 flex-1 text-[15px] font-medium leading-normal text-black">{info.phrase}<Sources info={info} /></p>
    </li>
  )
}

const Article = ({ a }) => (
  <li className="border-b border-neutral-200 last:border-0">
    <a href={a.lien} target="_blank" rel="noopener noreferrer" className="flex gap-3 py-3 text-[15px] leading-snug text-neutral-800 hover:underline">
      <span className="mt-1.5"><Pastille rubrique={a.rubrique} /></span>
      <span>{a.titre} <span className="text-neutral-600">{a.media}</span></span>
    </a>
  </li>
)

function Reste({ articles }) {
  const [ouvert, setOuvert] = useState(false)
  if (!articles.length) return null
  return (
    <section className="mt-4">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} className="flex min-h-11 w-full items-center justify-between rounded-xl bg-neutral-100 px-4 text-[15px] text-left font-semibold text-black hover:bg-neutral-200">
        Voir tout le reste ({articles.length})
        <ChevronDown className={`h-5 w-5 transition-transform ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {ouvert && (
        <ul className="mt-2">
          {articles.map((a) => <Article key={a.lien} a={a} />)}
        </ul>
      )}
    </section>
  )
}

// Politique et géopolitique : masquées, consultables d'un appui
function Politique({ infos, articles }) {
  const [ouvert, setOuvert] = useState(false)
  if (!infos.length && !articles.length) return null
  return (
    <section className="mt-2">
      <button type="button" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert} className="flex min-h-11 w-full items-center justify-between rounded-xl bg-neutral-100 px-4 text-left text-[15px] font-semibold text-black hover:bg-neutral-200">
        {ouvert ? 'Politique et géopolitique' : `Politique masquée (${infos.length + articles.length})`}
        <ChevronDown className={`h-5 w-5 transition-transform ${ouvert ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {ouvert && <ul className="mt-2">{infos.map((i, n) => <Ligne key={i.sources[0]?.lien || n} info={i} />)}{articles.map((a) => <Article key={a.lien} a={a} />)}</ul>}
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
  const { visibles, resteVisible, cachees, resteCache } = useMemo(() => {
    const politique = (x) => x.politique ?? estPolitique(x.phrase || x.titre, x.rubrique)
    const reste = edition.reste || []
    return { visibles: edition.infos.filter((i) => !politique(i) && !i.rumeur), resteVisible: reste.filter((a) => !politique(a)), cachees: edition.infos.filter((i) => politique(i) && !i.rumeur), resteCache: reste.filter(politique) }
  }, [edition])
  const une = useMemo(() => choisirUne(visibles), [visibles])
  // « Tout » : sans répéter la une. Dans un onglet : toutes les infos de la rubrique.
  const infos = rubrique ? visibles.filter((i) => i.rubrique === rubrique) : visibles.filter((i) => !une.includes(i))
  const deLaRubrique = (x) => !rubrique || x.rubrique === rubrique
  const reste = resteVisible.filter(deLaRubrique)
  const onglets = [{ id: null, nom: 'Tout' }, ...RUBRIQUES.filter((r) => visibles.some((i) => i.rubrique === r.id))]

  function choisir(id) {
    setRubrique(id)
    if (feuille.current?.getBoundingClientRect().top < 0) feuille.current.scrollIntoView()
  }

  return (
    <main>
      <h2 className="sr-only">À la une</h2>
      <div className="presse-defile mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 md:justify-center">
        {une.map((i, n) => <CarteUne key={i.sources[0]?.lien || n} info={i} rang={n} />)}
      </div>
      <div ref={feuille} className="min-h-[70dvh] pb-[max(4rem,env(safe-area-inset-bottom))]">
        <div className="sticky top-0 z-10 bg-white/95 pt-[env(safe-area-inset-top)]">
          <div className="presse-defile mx-auto flex max-w-2xl gap-1.5 overflow-x-auto px-4 py-2" role="group" aria-label="Rubriques">
            {onglets.map((o) => {
              const actif = o.id === rubrique
              return (
                <button key={o.nom} type="button" aria-pressed={actif} onClick={() => choisir(o.id)} style={actif ? styleActif(o.id) : undefined} className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold ${actif ? 'presse-actif text-black' : 'border-2 border-neutral-200 text-neutral-700 hover:border-neutral-400'}`}>
                  {o.id && <Pastille rubrique={o.id} />}{o.court || o.nom}
                </button>
              )
            })}
          </div>
        </div>
        <div className="mx-auto max-w-2xl px-4">
          {edition.mode === 'titres' && <p className="mb-1 text-[13px] text-neutral-600">Titres d’origine, pas encore résumés.</p>}
          <ul>{RUBRIQUES.flatMap((r) => infos.filter((i) => i.rubrique === r.id)).map((i, n) => <Ligne key={i.sources[0]?.lien || n} info={i} />)}</ul>
          <Reste articles={reste} />
          <Politique key={rubrique} infos={cachees.filter(deLaRubrique)} articles={resteCache.filter(deLaRubrique)} />
        </div>
      </div>
    </main>
  )
}

const VUES = [{ id: null, nom: 'Actus' }, { id: 'calendrier', nom: 'Calendrier' }, { id: 'concerts', nom: 'Concerts' }]
const ECRANS = { calendrier: Calendrier, concerts: Concerts, gouts: Gouts }

export default function PresseApp({ retour = '/' }) {
  const [params, setParams] = useSearchParams()
  const vue = Object.hasOwn(ECRANS, params.get('vue')) ? params.get('vue') : null
  const Ecran = ECRANS[vue] || Actus
  return (
    <div className="min-h-[100dvh] bg-white text-black">
      <header className="pt-[max(0.25rem,env(safe-area-inset-top))]">
        <div className="mx-auto flex max-w-2xl items-center gap-1 px-2">
          <Link to={retour} aria-label="Retour à l’accueil" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-neutral-100"><ArrowLeft className="h-5 w-5" /></Link>
          <nav className="presse-defile flex min-w-0 flex-1 gap-1 overflow-x-auto py-1.5" aria-label="Vues">
            {VUES.map((v) => (
              <button key={v.nom} type="button" aria-pressed={v.id === vue} onClick={() => setParams(v.id ? { vue: v.id } : {}, { replace: true })} style={v.id === vue ? styleActif('monde') : undefined} className={`presse-titre h-10 shrink-0 rounded-full px-3 text-[15px] font-semibold ${v.id === vue ? 'presse-actif text-black' : 'border-2 border-transparent text-neutral-700 hover:bg-neutral-100'}`}>{v.nom}</button>
            ))}
          </nav>
          <button type="button" aria-label="Mes goûts" aria-pressed={vue === 'gouts'} onClick={() => setParams({ vue: 'gouts' }, { replace: true })} style={vue === 'gouts' ? styleActif('monde') : undefined} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${vue === 'gouts' ? 'presse-actif' : 'border-2 border-transparent hover:bg-neutral-100'}`}><SlidersHorizontal className="h-5 w-5" /></button>
        </div>
      </header>
      <Ecran />
    </div>
  )
}

function Actus() {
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

  return (
    <>
      <div className="mt-2"><Jours dernier={dernier} jour={jour} choisir={setJour} /></div>
      <h1 className="presse-titre mx-auto mt-3 max-w-2xl px-4 text-lg font-semibold first-letter:uppercase">{jourEnLettres(jour)}</h1>

      {etat === 'chargement' && <Message>Ouverture du condensé…</Message>}
      {etat === 'preparation' && <Message>Je prépare le condensé d’hier. Ça peut prendre une minute.</Message>}
      {etat === 'absente' && <Message action={jour === dernier ? recharger : undefined}>{jour === dernier ? 'Aucun article trouvé pour cette journée.' : 'Pas de condensé pour cette journée.'}</Message>}
      {etat === 'erreur' && <Message action={recharger}>Le condensé n’a pas pu être chargé.</Message>}
      {etat === 'prete' && <Edition key={jour} edition={edition} />}
    </>
  )
}
