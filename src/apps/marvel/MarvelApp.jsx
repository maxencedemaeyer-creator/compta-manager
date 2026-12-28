import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Check, Play } from 'lucide-react'
import '@fontsource/lexend/latin-400.css'
import '@fontsource/lexend/latin-600.css'
import '@fontsource/lexend/latin-800.css'
import '@fontsource/bebas-neue/latin-400.css'
import './marvel.css'
import CarteFilm from './CarteFilm.jsx'
import Fiche from './Fiche.jsx'
import Affiche from './Affiche.jsx'
import { FILMS, TRIS, dateCourte, dateIso, estSorti, grouper, ordonner, sagaDe } from './films.js'
import { useVus } from './acces.js'
import { useAffiches } from './affiches.js'
import { CLE_LOCALE_TRI } from './reglages.js'

// =============================================================
//  MARVEL : suivre les longs métrages du MCU déjà vus.
//  Grille d'affiches (pastille verte = vu), 3 tris (sortie, par film, chronologie),
//  fiche détaillée de chaque film.
//
//  Pour la brancher sur un site : une seule route
//    <Route path="/marvel/*" element={<MarvelApp base="/marvel" retour="/" />} />
//  Voir README.md (dépendances, Firestore, export vers un autre site).
// =============================================================

const FILTRES = [
  { id: 'tous', nom: 'Tous' },
  { id: 'avoir', nom: 'À voir' },
  { id: 'vus', nom: 'Vus' },
]

function lireTri() {
  try {
    const t = JSON.parse(localStorage.getItem(CLE_LOCALE_TRI)) || {}
    return {
      tri: TRIS.some((x) => x.id === t.tri) ? t.tri : 'sortie',
      filtre: FILTRES.some((x) => x.id === t.filtre) ? t.filtre : 'tous',
      series: t.series !== false,
      horsMcu: t.horsMcu !== false,
    }
  } catch {
    return { tri: 'sortie', filtre: 'tous', series: true, horsMcu: true }
  }
}

function Marvel({ base, retour }) {
  const { filmId } = useParams()
  const naviguer = useNavigate()
  const { vus, marquer, erreur } = useVus()
  const urls = useAffiches(FILMS)
  const [{ tri, filtre, series, horsMcu }, setChoix] = useState(lireTri)
  const choisir = (c) => setChoix((avant) => {
    const suivant = { ...avant, ...c }
    try { localStorage.setItem(CLE_LOCALE_TRI, JSON.stringify(suivant)) } catch { /* rien */ }
    return suivant
  })

  // Ce qu'on montre : films du MCU + séries et films hors MCU si leurs boutons sont cochés
  const catalogue = useMemo(() => FILMS.filter((f) => (f.type === 'serie' ? series : f.type === 'hors-mcu' ? horsMcu : true)), [series, horsMcu])

  const aujourdhui = dateIso()
  const sortis = catalogue.filter((f) => f.sortie <= aujourdhui)
  const nbVus = sortis.filter((f) => vus[f.id]).length
  const minutesVues = sortis.filter((f) => vus[f.id]).reduce((t, f) => t + (f.duree || 0), 0)
  const pourcent = sortis.length ? Math.round((nbVus / sortis.length) * 100) : 0

  const visibles = useMemo(() => catalogue.filter((f) => {
    if (filtre === 'vus') return !!vus[f.id]
    if (filtre === 'avoir') return !vus[f.id]
    return true
  }), [catalogue, filtre, vus])
  const groupes = grouper(visibles, tri)
  const ordre = ordonner(catalogue, tri)
  const prochain = ordre.find((f) => estSorti(f) && !vus[f.id])
  const film = filmId ? FILMS.find((f) => f.id === filmId) : null

  // Pas de défilement de la grille derrière la fiche
  useEffect(() => {
    if (!film) return
    const avant = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = avant }
  }, [film])

  useEffect(() => {
    if (filmId && !film) naviguer(base, { replace: true })
  }, [filmId, film, base, naviguer])

  const basculer = (f) => marquer(f.id, vus[f.id] ? null : dateIso())

  return (
    <div className="marvel min-h-[100dvh] bg-zinc-950 text-white">
      {/* en-tête */}
      <header className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#e23636]/40 via-zinc-950 to-zinc-950" />
        <div className="relative mx-auto max-w-6xl px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))]">
          <div className="flex items-center gap-3">
            {retour && (
              <Link to={retour} aria-label="Retour" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white/80">
                <ArrowLeft size={18} />
              </Link>
            )}
            <h1 className="marvel-titre rounded bg-[#e23636] px-2.5 pb-0 pt-1 text-3xl leading-none text-white shadow-lg shadow-red-900/40">MARVEL</h1>
            <span className="text-sm text-white/60">Mes films du MCU</span>
          </div>

          {/* progression */}
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <div className="marvel-titre text-5xl leading-none">
                {nbVus}<span className="text-2xl text-white/40"> / {sortis.length}</span>
              </div>
              <div className="mt-1 text-xs text-white/55">vus{minutesVues > 0 && <> · {Math.floor(minutesVues / 60)} h {String(minutesVues % 60).padStart(2, '0')} devant l’écran</>}</div>
            </div>
            <div className="marvel-titre text-4xl text-emerald-400">{pourcent}%</div>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 transition-all duration-500" style={{ width: `${pourcent}%` }} />
          </div>
          {erreur && <p className="mt-2 text-xs text-amber-300/90">{erreur}</p>}
        </div>
      </header>

      {/* barre des tris (collante) */}
      <div className="sticky top-0 z-20 border-b border-white/5 bg-zinc-950/85 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 py-2.5">
          <div className="grid grid-cols-3 rounded-xl bg-white/5 p-1 ring-1 ring-white/10">
            {TRIS.map((t) => (
              <button
                key={t.id}
                onClick={() => { choisir({ tri: t.id }); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                className={`rounded-lg py-1.5 text-sm font-semibold transition ${tri === t.id ? 'bg-[#e23636] text-white shadow' : 'text-white/60'}`}
              >
                {t.nom}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-2">
            {FILTRES.map((f) => (
              <button
                key={f.id}
                onClick={() => choisir({ filtre: f.id })}
                className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${filtre === f.id ? 'bg-white text-zinc-900 ring-white' : 'text-white/60 ring-white/15'}`}
              >
                {f.nom}
              </button>
            ))}
            <span className="ml-auto text-xs text-white/40">{visibles.length} titre{visibles.length > 1 ? 's' : ''}</span>
          </div>
          <div className="mt-2 flex gap-2">
            <Interrupteur actif={series} onClick={() => choisir({ series: !series })} couleur="bg-sky-500">Séries</Interrupteur>
            <Interrupteur actif={horsMcu} onClick={() => choisir({ horsMcu: !horsMcu })} couleur="bg-amber-500">Films hors MCU</Interrupteur>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-16">
        {/* prochain film à voir */}
        {prochain && filtre !== 'vus' && (
          <Link to={`${base}/${prochain.id}`} className="mt-4 flex items-center gap-3 overflow-hidden rounded-2xl bg-gradient-to-r from-white/10 to-white/[0.03] p-2.5 ring-1 ring-white/10">
            <div className="aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg">
              <Affiche film={prochain} url={urls[prochain.id]} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#ff6b6b]">
                {tri === 'chrono' ? 'Prochain dans l’histoire' : tri === 'saga' ? `Prochain · ${sagaDe(prochain).nom}` : 'Prochain à voir'}
              </div>
              <div className="truncate font-semibold">{prochain.titre}</div>
              <div className="text-xs text-white/50">{dateCourte(prochain.sortie)}</div>
            </div>
            <button
              onClick={(e) => { e.preventDefault(); basculer(prochain) }}
              className="flex shrink-0 items-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-white active:scale-95"
            >
              <Check size={15} strokeWidth={3} />Vu
            </button>
          </Link>
        )}
        {!prochain && nbVus === sortis.length && sortis.length > 0 && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-emerald-500/15 p-4 ring-1 ring-emerald-500/40">
            <Play className="text-emerald-300" />
            <div className="text-sm text-emerald-100">Tout ce qui est sorti est vu. Rendez-vous au prochain !</div>
          </div>
        )}

        {groupes.length === 0 && (
          <p className="mt-16 text-center text-sm text-white/50">{filtre === 'vus' ? 'Rien de coché pour l’instant.' : 'Tout est vu !'}</p>
        )}

        {groupes.map((g) => {
          const vusGroupe = g.films.filter((f) => vus[f.id]).length
          return (
            <section key={g.cle} className="mt-7">
              <div className="mb-3 flex items-end justify-between gap-3">
                <div className="flex items-center gap-2">
                  {g.couleur && <span className="h-6 w-1.5 rounded-full" style={{ background: g.couleur }} />}
                  <div>
                    <h2 className="marvel-titre text-3xl leading-none">{g.titre}</h2>
                    {g.sousTitre && <div className="mt-0.5 text-[11px] text-white/45">{g.sousTitre}</div>}
                  </div>
                </div>
                {filtre === 'tous' && (
                  <div className={`rounded-full px-2 py-0.5 text-xs font-semibold ${vusGroupe === g.films.length ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-white/50'}`}>
                    {vusGroupe}/{g.films.length}
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
                {g.films.map((f) => (
                  <CarteFilm
                    key={f.id}
                    film={f}
                    url={urls[f.id]}
                    vu={!!vus[f.id]}
                    sorti={f.sortie <= aujourdhui}
                    rang={tri === 'chrono' ? f.chrono : null}
                    lien={`${base}/${f.id}`}
                    onBasculer={() => basculer(f)}
                  />
                ))}
              </div>
            </section>
          )
        })}

        <p className="mt-12 text-center text-[11px] leading-relaxed text-white/30">
          Liste d’après Wikipédia · affiches : Wikipédia · ordre chronologique : Wikipédia.
        </p>
      </main>

      {film && <Fiche film={film} urls={urls} vu={vus[film.id]} ordre={ordre} base={base} onMarquer={marquer} />}
    </div>
  )
}

// Bouton à cocher : afficher ou non un type de titres
function Interrupteur({ actif, onClick, couleur, children }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={actif}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold ring-1 transition ${actif ? 'bg-white/10 text-white ring-white/25' : 'text-white/45 ring-white/10'}`}
    >
      <span className={`grid h-4 w-4 place-items-center rounded ${actif ? couleur : 'ring-1 ring-white/30'}`}>
        {actif && <Check size={12} strokeWidth={4} className="text-white" />}
      </span>
      {children}
    </button>
  )
}

export default function MarvelApp({ base = '/marvel', retour = '/' }) {
  return (
    <Routes>
      <Route path=":filmId?" element={<Marvel base={base} retour={retour} />} />
    </Routes>
  )
}
