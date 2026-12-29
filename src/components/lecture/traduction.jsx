import { useCallback, useEffect, useRef, useState } from 'react'
import { Languages, Square, Volume2 } from 'lucide-react'
import { LANGUES, dire, preparerTraducteur, seTaire, traducteurDejaGarde, traduireTexte } from '../../utils/traducteur.js'

// =============================================================
//  Appli « Lis-moi » : morceaux d'écran du traducteur
//  - useTraduction(texte, de, vers, actif) : lignes traduites au fur et à mesure
//  - BoutonEcouter, Preparation (premier téléchargement), TraductionTexte (les deux langues)
// =============================================================
export function useTraduction(texte, de, vers, actif = true, delai = 0) {
  const [etat, setEtat] = useState({ lignes: [], enCours: false, preparation: null, erreur: null })
  const [essai, setEssai] = useState(0)
  useEffect(() => {
    if (!actif || !texte.trim()) {
      setEtat({ lignes: [], enCours: false, preparation: null, erreur: null })
      return
    }
    let vivant = true
    const maj = (m) => vivant && setEtat((e) => ({ ...e, ...m }))
    const attente = setTimeout(async () => {
      maj({ enCours: true, erreur: null })
      try {
        const garde = await traducteurDejaGarde(de, vers)
        // (la barre n'apparaît que s'il y a vraiment quelque chose à télécharger)
        await preparerTraducteur(de, vers, garde ? undefined : (p) => maj({ preparation: p }))
        maj({ preparation: null })
        await traduireTexte(texte, de, vers, { onLignes: (lignes) => maj({ lignes }), annule: () => !vivant })
        maj({ enCours: false })
      } catch (e) {
        console.warn('Traducteur :', e)
        maj({
          enCours: false,
          preparation: null,
          erreur: /Traducteur|langue|appareil/.test(e.message) ? e.message : 'Le traducteur n’a pas pu se préparer. Vérifie la connexion internet et réessaie.',
        })
      }
    }, delai)
    return () => {
      vivant = false
      clearTimeout(attente)
    }
  }, [texte, de, vers, actif, delai, essai])
  return { ...etat, reessayer: () => setEssai((n) => n + 1) }
}

/** 🔊 lit un texte avec la voix de l'appareil, dans la bonne langue (re-toucher = arrêter). */
export function BoutonEcouter({ texte, langue, petit = false, clair = false }) {
  const [parle, setParle] = useState(false)
  const vivant = useRef(true)
  useEffect(() => {
    vivant.current = true
    return () => {
      vivant.current = false
      seTaire()
    }
  }, [])
  if (typeof speechSynthesis === 'undefined') return null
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

export function Preparation({ valeur }) {
  if (valeur === null || valeur === undefined) return null
  return (
    <div className="rounded-2xl bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
      <p>
        <b>Première fois :</b> je télécharge le traducteur (≈ 26 Mo, une seule fois).
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-indigo-200/60">
        <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all" style={{ width: `${Math.max(3, valeur * 100)}%` }} />
      </div>
    </div>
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
export function TraductionTexte({ texte, de, vers, onChangerSens, taillePx, famille, interligne, couleur }) {
  const { lignes, enCours, preparation, erreur, reessayer } = useTraduction(texte, de, vers)
  const style = useCallback((l) => ({ fontSize: taillePx * (l.type === 'titre' ? 1.25 : 1), fontWeight: l.type === 'titre' ? 700 : 400, lineHeight: interligne }), [taillePx, interligne])
  return (
    <div style={{ color: couleur, fontFamily: famille }}>
      <div className="mb-5 flex flex-wrap items-center gap-3" style={{ fontFamily: "'Lexend', system-ui, sans-serif" }}>
        <span className="flex items-center gap-2 font-semibold text-indigo-900">
          <Languages size={20} /> {LANGUES[de].drapeau} {LANGUES[de].nom} → {LANGUES[vers].drapeau} {LANGUES[vers].nom}
        </span>
        <button onClick={onChangerSens} className="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700">
          Changer de sens
        </button>
        <span className="text-sm text-indigo-950/45">{enCours && preparation === null ? 'Je traduis…' : 'Traduction automatique : elle peut se tromper.'}</span>
      </div>
      <div className="space-y-3" style={{ fontFamily: "'Lexend', system-ui, sans-serif" }}>
        <Preparation valeur={preparation} />
        <Erreur message={erreur} onReessayer={reessayer} />
      </div>
      <ul className="mt-3 space-y-4">
        {lignes.map((l, i) => (
          <li key={i} className="grid gap-x-8 gap-y-1 border-b border-indigo-950/5 pb-4 sm:grid-cols-2">
            <p lang={de} className="opacity-60" style={style(l)}>
              {l.puce && `${l.puce} `}
              {l.source}
            </p>
            <div className="flex items-start gap-2">
              <p lang={vers} className="min-w-0 flex-1" style={style(l)}>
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
