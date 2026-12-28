import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clapperboard, Clock, ExternalLink, Hourglass, Undo2, X } from 'lucide-react'
import Affiche from './Affiche.jsx'
import { FILMS, PHASES, dateCourte, dateIso, dateLongue, dureeTexte, estSorti, sagaDe } from './films.js'

// Fiche d'un film, par-dessus la grille (la grille garde sa position).
export default function Fiche({ film, urls, vu, ordre, base, onMarquer }) {
  const url = urls[film.id]
  const naviguer = useNavigate()
  const saga = sagaDe(film)
  const phase = PHASES[film.phase]
  const sorti = estSorti(film)
  const i = ordre.findIndex((f) => f.id === film.id)
  const precedent = i > 0 ? ordre[i - 1] : null
  const suivant = i >= 0 && i < ordre.length - 1 ? ordre[i + 1] : null
  const serie = film.type === 'serie'
  const hors = film.type === 'hors-mcu'
  const numSortie = FILMS.filter((f) => !f.type).sort((a, b) => a.sortie.localeCompare(b.sortie)).findIndex((f) => f.id === film.id) + 1
  const fermer = () => naviguer(base)
  const defile = useRef(null)
  const toucher = useRef(null)

  // Échap ferme, flèches = film précédent / suivant
  useEffect(() => {
    const touche = (e) => {
      if (e.target.tagName === 'INPUT') return
      if (e.key === 'Escape') fermer()
      if (e.key === 'ArrowLeft' && precedent) naviguer(`${base}/${precedent.id}`, { replace: true })
      if (e.key === 'ArrowRight' && suivant) naviguer(`${base}/${suivant.id}`, { replace: true })
    }
    window.addEventListener('keydown', touche)
    return () => window.removeEventListener('keydown', touche)
  })

  useEffect(() => {
    defile.current?.scrollTo({ top: 0 })
  }, [film.id])

  // Glisser à gauche / à droite = film suivant / précédent
  const debutToucher = (e) => {
    const t = e.touches[0]
    toucher.current = { x: t.clientX, y: t.clientY }
  }
  const finToucher = (e) => {
    if (!toucher.current) return
    const t = e.changedTouches[0]
    const dx = t.clientX - toucher.current.x
    const dy = t.clientY - toucher.current.y
    toucher.current = null
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6) return
    const cible = dx < 0 ? suivant : precedent
    if (cible) naviguer(`${base}/${cible.id}`, { replace: true })
  }

  return (
    <div className="marvel-fondu fixed inset-0 z-50 bg-black/70 backdrop-blur-sm" onClick={fermer}>
      <div
        ref={defile}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={debutToucher}
        onTouchEnd={finToucher}
        className="marvel-monte absolute inset-0 overflow-y-auto overscroll-contain bg-zinc-950 sm:inset-x-auto sm:inset-y-6 sm:left-1/2 sm:w-[640px] sm:-translate-x-1/2 sm:rounded-3xl sm:shadow-2xl sm:ring-1 sm:ring-white/10"
      >
        {/* fond : l'affiche floutée */}
        <div className="relative">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden">
            {url && <img src={url} alt="" className="h-full w-full scale-125 object-cover opacity-50 blur-2xl" />}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-zinc-950/60 to-zinc-950" />
          </div>

          {/* barre du haut */}
          <div className="sticky top-0 z-10 flex items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
            <button onClick={fermer} aria-label="Fermer" className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white backdrop-blur">
              <X size={20} />
            </button>
            <div className="flex gap-2">
              <button disabled={!precedent} onClick={() => naviguer(`${base}/${precedent.id}`, { replace: true })} aria-label="Film précédent" className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white backdrop-blur disabled:opacity-30">
                <ChevronLeft size={22} />
              </button>
              <button disabled={!suivant} onClick={() => naviguer(`${base}/${suivant.id}`, { replace: true })} aria-label="Film suivant" className="grid h-10 w-10 place-items-center rounded-full bg-black/50 text-white backdrop-blur disabled:opacity-30">
                <ChevronRight size={22} />
              </button>
            </div>
          </div>

          {/* en-tête : affiche + titre */}
          <div className="relative flex gap-4 px-5 pt-4">
            <div className={`aspect-[2/3] w-32 shrink-0 overflow-hidden rounded-xl shadow-2xl shadow-black sm:w-40 ${vu ? 'ring-2 ring-emerald-400 ring-offset-2 ring-offset-zinc-950' : ''}`}>
              <Affiche film={film} url={url} grand />
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {hors ? (
                  <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-zinc-950">Hors MCU</span>
                ) : (
                  <span className="rounded-md bg-[#e23636] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">{phase.nom}</span>
                )}
                {serie && <span className="rounded-md bg-sky-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">Série</span>}
                <span className="rounded-md px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: `${saga.couleur}55`, boxShadow: `inset 0 0 0 1px ${saga.couleur}` }}>{saga.nom}</span>
              </div>
              <h2 className="marvel-titre mt-2 text-4xl leading-[0.95] text-white sm:text-5xl">{film.titre}</h2>
              {film.vo !== film.titre && <div className="mt-1 text-xs italic text-white/50">{film.vo}</div>}
              <div className="mt-3 space-y-1 text-[13px] text-white/75">
                <div className="flex items-center gap-1.5"><CalendarDays size={14} className="text-white/40" />{dateLongue(film.sortie)}{!sorti && <span className="ml-1 rounded bg-white/10 px-1.5 text-[11px]">à venir</span>}</div>
                {serie && <div className="flex items-center gap-1.5"><Clock size={14} className="text-white/40" />{film.saisons} saison{film.saisons > 1 ? 's' : ''} · {film.episodes} épisodes</div>}
                {film.duree && <div className="flex items-center gap-1.5"><Clock size={14} className="text-white/40" />{dureeTexte(film.duree)}</div>}
                <div className="flex items-center gap-1.5"><Clapperboard size={14} className="text-white/40" />{film.realisation}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="relative px-5 pb-[max(2rem,env(safe-area-inset-bottom))]">
          {/* bouton vu / pas vu */}
          {sorti ? (
            vu ? (
              <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-500/15 p-3 ring-1 ring-emerald-500/40">
                <span className="marvel-pop grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-500 text-white"><Check size={22} strokeWidth={3.5} /></span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-emerald-300">Vu</div>
                  <label className="flex items-center gap-1 text-xs text-white/60">
                    le
                    <input
                      type="date"
                      value={vu.vuLe || ''}
                      max={dateIso()}
                      onChange={(e) => e.target.value && onMarquer(film.id, e.target.value)}
                      className="rounded bg-transparent text-white/80 [color-scheme:dark]"
                    />
                  </label>
                </div>
                <button onClick={() => onMarquer(film.id, null)} className="flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2 text-xs font-medium text-white/80 active:bg-white/20">
                  <Undo2 size={14} />Pas vu
                </button>
              </div>
            ) : (
              <button onClick={() => onMarquer(film.id, dateIso())} className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-base font-bold text-white shadow-lg shadow-emerald-900/40 transition active:scale-[0.98]">
                <Check size={20} strokeWidth={3} />{serie ? 'J’ai vu cette série' : 'J’ai vu ce film'}
              </button>
            )
          ) : (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-white/5 p-3 text-sm text-white/70 ring-1 ring-white/10">
              <Hourglass size={20} className="text-[#e23636]" />Sortie le {dateLongue(film.sortie)} : patience !
            </div>
          )}

          {/* repères */}
          <div className="mt-5 grid grid-cols-3 gap-2 text-center">
            <Repere titre={hors ? 'Studio' : 'Sortie'} valeur={hors ? film.studio : serie ? 'Série Disney+' : `${numSortie}ᵉ film`} petit={hors && film.studio.length > 14} />
            <Repere titre="Chronologie" valeur={hors ? 'Hors MCU' : `${film.chrono}ᵉ`} />
            <Repere titre="Se passe en" valeur={film.epoque} petit={film.epoque.length > 12} />
          </div>

          {film.lien && (
            <div className="mt-5 rounded-2xl bg-amber-500/10 p-3 text-sm leading-relaxed text-amber-100 ring-1 ring-amber-500/30">
              <span className="font-semibold text-amber-300">Lien avec le MCU : </span>{film.lien}
            </div>
          )}

          <Section titre="L’histoire">
            <p className="text-[15px] leading-relaxed text-white/85">{film.resume}</p>
          </Section>

          {film.persos.length > 0 && (
            <Section titre="Les personnages">
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {film.persos.map(([perso, acteur]) => (
                  <li key={perso} className="flex items-center gap-3 rounded-xl bg-white/5 p-2 ring-1 ring-white/5">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-white" style={{ background: `linear-gradient(135deg, ${saga.couleur}, #27272a)` }}>
                      {initiales(perso)}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{perso}</div>
                      <div className="truncate text-xs text-white/50">{acteur}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section titre="Dans la même saga">
            <div className="marvel-defile -mx-5 flex gap-3 overflow-x-auto px-5 pb-1">
              {FILMS.filter((f) => f.saga === film.saga).sort((a, b) => a.sortie.localeCompare(b.sortie)).map((f) => (
                <Link key={f.id} to={`${base}/${f.id}`} replace className={`w-20 shrink-0 ${f.id === film.id ? 'opacity-100' : 'opacity-60'}`}>
                  <div className={`aspect-[2/3] overflow-hidden rounded-lg bg-zinc-800 ${f.id === film.id ? 'ring-2 ring-white' : ''}`}>
                    <Affiche film={f} url={urls[f.id]} />
                  </div>
                  <div className="mt-1 line-clamp-2 text-[10px] leading-tight text-white/70">{f.titre}</div>
                  <div className="text-[9px] text-white/40">{dateCourte(f.sortie).split(' ').pop()}</div>
                </Link>
              ))}
            </div>
          </Section>

          <a
            href={`https://fr.wikipedia.org/wiki/${encodeURIComponent(film.wikiFr.replace(/ /g, '_'))}`}
            target="_blank"
            rel="noreferrer"
            className="mt-6 flex items-center justify-center gap-1.5 text-xs text-white/40"
          >
            En savoir plus sur Wikipédia <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  )
}

function Repere({ titre, valeur, petit }) {
  return (
    <div className="rounded-xl bg-white/5 px-2 py-2.5 ring-1 ring-white/5">
      <div className="text-[10px] uppercase tracking-wider text-white/40">{titre}</div>
      <div className={`mt-0.5 font-semibold leading-tight text-white ${petit ? 'text-[11px]' : 'text-sm'}`}>{valeur}</div>
    </div>
  )
}

function Section({ titre, children }) {
  return (
    <section className="mt-7">
      <h3 className="marvel-titre mb-2.5 text-2xl text-white/90">{titre}</h3>
      {children}
    </section>
  )
}

function initiales(nom) {
  const principal = nom.split('/').pop().replace(/\(.*\)/, '').trim()
  const mots = principal.split(/\s+/).filter((m) => /^[A-ZÀ-Ý]/.test(m) || /^\p{Lu}/u.test(m))
  return (mots.slice(0, 2).map((m) => m[0]).join('') || principal[0] || '?').toUpperCase()
}
