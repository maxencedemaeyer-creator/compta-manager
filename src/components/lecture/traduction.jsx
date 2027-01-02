import { useCallback, useEffect, useRef, useState } from 'react'
import { Languages, Square, Volume2 } from 'lucide-react'
import { ErreurTraduction, LANGUES, attributsLangue, dire, seTaire, traduireTexte, voixPour } from '../../utils/traducteur.js'

// =============================================================
//  Appli « Lis-moi » : morceaux d'écran du traducteur
//  - useTraduction(texte, de, vers, actif) : lignes traduites au fur et à mesure
//  - ChoixLangue, BoutonEcouter, Erreur, TraductionTexte (les deux langues)
// =============================================================
export function useTraduction(texte, de, vers, actif = true, delai = 0) {
  const [etat, setEtat] = useState({ lignes: [], enCours: false, erreur: null })
  const [essai, setEssai] = useState(0)
  useEffect(() => {
    if (!actif || !texte.trim()) {
      setEtat({ lignes: [], enCours: false, erreur: null })
      return
    }
    let vivant = true
    const maj = (m) => vivant && setEtat((e) => ({ ...e, ...m }))
    // (tout de suite : l'ancienne traduction ne doit pas passer pour celle du nouveau texte)
    maj({ enCours: true, erreur: null })
    const attente = setTimeout(async () => {
      try {
        await traduireTexte(texte, de, vers, { onLignes: (lignes) => maj({ lignes }), annule: () => !vivant })
        maj({ enCours: false })
      } catch (e) {
        console.warn('Traducteur :', e)
        maj({ lignes: [], enCours: false, erreur: e instanceof ErreurTraduction ? e.message : 'Le traducteur a eu un problème. Réessaie.' })
      }
    }, delai)
    return () => {
      vivant = false
      clearTimeout(attente)
    }
  }, [texte, de, vers, actif, delai, essai])
  return { ...etat, reessayer: () => setEssai((n) => n + 1) }
}

/** Choix d'une langue (liste de l'appareil : facile au doigt). */
export function ChoixLangue({ valeur, onChange, label, className = '', sombre = false }) {
  return (
    <select
      value={valeur}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      aria-label={label}
      className={`min-w-0 cursor-pointer rounded-2xl font-semibold outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${sombre ? 'bg-white/10 text-white' : 'bg-white text-indigo-950 shadow-sm ring-1 ring-indigo-950/5'} ${className}`}
    >
      {Object.entries(LANGUES).map(([id, l]) => (
        <option key={id} value={id} className="text-indigo-950">
          {l.drapeau} {l.nom}
        </option>
      ))}
    </select>
  )
}

// Les voix de l'appareil arrivent parfois un peu après l'ouverture de la page
function useVoixDispo(langue) {
  const [dispo, setDispo] = useState(() => !!voixPour(langue))
  useEffect(() => {
    const voir = () => setDispo(!!voixPour(langue))
    voir()
    globalThis.speechSynthesis?.addEventListener?.('voiceschanged', voir)
    return () => globalThis.speechSynthesis?.removeEventListener?.('voiceschanged', voir)
  }, [langue])
  return dispo
}

/** 🔊 lit un texte avec la voix de l'appareil, dans la bonne langue (re-toucher = arrêter). */
export function BoutonEcouter({ texte, langue, petit = false, clair = false }) {
  const [parle, setParle] = useState(false)
  const vivant = useRef(true)
  const voixDispo = useVoixDispo(langue)
  useEffect(() => {
    vivant.current = true
    return () => {
      vivant.current = false
      seTaire()
    }
  }, [])
  if (!voixDispo) return null
  const taille = petit ? 'h-9 w-9' : 'h-11 w-11'
  return (
    <button
      type="button"
      disabled={!texte?.trim()}
      onClick={(e) => {
        e.stopPropagation()
        if (parle) {
          seTaire()
          setParle(false)
        } else if (dire(texte, langue, { onFin: () => vivant.current && setParle(false) })) setParle(true)
      }}
      className={`flex ${taille} shrink-0 items-center justify-center rounded-full transition disabled:opacity-30 ${clair ? 'text-white active:bg-white/15' : 'bg-indigo-50 text-indigo-700 active:bg-indigo-100'}`}
      aria-label={parle ? 'Arrêter' : `Écouter en ${LANGUES[langue].nom.toLowerCase()}`}
    >
      {parle ? <Square size={petit ? 14 : 16} fill="currentColor" /> : <Volume2 size={petit ? 17 : 20} />}
    </button>
  )
}

export function Erreur({ message, onReessayer }) {
  if (!message) return null
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-900 ring-1 ring-rose-200">
      <span className="min-w-0 flex-1">{message}</span>
      <button onClick={onReessayer} className="shrink-0 rounded-full bg-white px-3 py-1.5 font-semibold text-rose-800 shadow-sm">
        Réessayer
      </button>
    </div>
  )
}

/** Une lecture dans les deux langues : chaque ligne d'origine à côté (ou au-dessus) de sa traduction. */
export function TraductionTexte({ texte, de, vers, onDe, onVers, taillePx, famille, interligne, couleur }) {
  const { lignes, enCours, erreur, reessayer } = useTraduction(texte, de, vers)
  const style = useCallback((l) => ({ fontSize: taillePx * (l.type === 'titre' ? 1.25 : 1), fontWeight: l.type === 'titre' ? 700 : 400, lineHeight: interligne }), [taillePx, interligne])
  return (
    <div style={{ color: couleur, fontFamily: famille }}>
      <div className="mb-5 flex flex-wrap items-center gap-3" style={{ fontFamily: "'Lexend', system-ui, sans-serif" }}>
        <Languages size={20} className="text-indigo-900" />
        <ChoixLangue valeur={de} onChange={onDe} label="Langue du texte" className="h-11 px-3" />
        <span aria-hidden>→</span>
        <ChoixLangue valeur={vers} onChange={onVers} label="Traduire en" className="h-11 px-3" />
        <span className="text-sm text-indigo-950/45">{enCours ? 'Je traduis…' : 'Traduction automatique : elle peut se tromper.'}</span>
      </div>
      <div className="space-y-3" style={{ fontFamily: "'Lexend', system-ui, sans-serif" }}>
        <Erreur message={erreur} onReessayer={reessayer} />
      </div>
      <ul className="mt-3 space-y-4">
        {lignes.map((l, i) => (
          <li key={i} className="grid gap-x-8 gap-y-1 border-b border-indigo-950/5 pb-4 sm:grid-cols-2">
            <p {...attributsLangue(de)} className="opacity-60" style={style(l)}>
              {l.puce && `${l.puce} `}
              {l.source}
            </p>
            <div className="flex items-start gap-2">
              <p {...attributsLangue(vers)} className="min-w-0 flex-1" style={style(l)}>
                {l.puce && `${l.puce} `}
                {l.cible ?? <span className="inline-block h-[0.8em] w-2/3 animate-pulse rounded-full bg-indigo-950/10" />}
              </p>
              {l.cible && /\p{L}/u.test(l.cible) && <BoutonEcouter texte={l.cible} langue={vers} petit />}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
