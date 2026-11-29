import { useMemo, useState } from 'react'
import { ArrowRight, Eraser, Eye, Search } from 'lucide-react'
import { CAT, libelleCC } from './categories.js'
import { memeEnsemble, motsParCC, tirerManche, tokeniser } from './logique.js'
import { PHRASES } from './phrases.js'
import { Bulle, FinDeManche, PastilleCat, Progression } from './ui.jsx'

// =============================================================
//  Volet « Retrouve » : cliquer sur les mots qui forment le CC,
//  puis valider. La réponse donne la catégorie (émoji + question).
// =============================================================
const NB_PHRASES = 8

function PhraseRetrouve({ phrase, onFini }) {
  const tokens = useMemo(() => tokeniser(phrase), [phrase])
  const motsCC = useMemo(() => motsParCC(tokens, phrase.ccs.length), [tokens, phrase])
  const [selection, setSelection] = useState(() => new Set())
  const [trouves, setTrouves] = useState([]) // indices des CC trouvés, dans l'ordre
  const [erreurs, setErreurs] = useState(0)
  const [revele, setRevele] = useState(false)
  const [message, setMessage] = useState(null)
  const [secoue, setSecoue] = useState(0)

  const restants = phrase.ccs.filter((c) => !trouves.includes(c.i))
  const termine = restants.length === 0 || revele
  const montres = revele ? phrase.ccs.map((c) => c.i) : trouves

  const basculer = (id) => {
    if (termine) return
    setMessage(null)
    setSelection((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  }

  const valider = () => {
    if (!selection.size || termine) return
    const cible = restants.find((c) => memeEnsemble(motsCC[c.i], selection))
    if (cible) {
      setTrouves((t) => [...t, cible.i])
      setSelection(new Set())
      setMessage(null)
      return
    }
    setErreurs((e) => e + 1)
    setSecoue((n) => n + 1)
    const touche = restants.some((c) => [...selection].some((id) => motsCC[c.i].has(id)))
    setMessage(
      touche
        ? 'Tu y es presque ! Ce n’est pas tout à fait le bon groupe de mots : regarde bien où le CC commence et où il finit.'
        : 'Ce groupe de mots n’est pas un CC. Astuce : un CC peut se supprimer ou se déplacer, et il répond à Où ? Quand ? Comment ? Pourquoi ?…',
    )
    setSelection(new Set())
  }

  const montrer = () => {
    setRevele(true)
    setSelection(new Set())
    setMessage(null)
  }

  // Couleur d'un mot appartenant à un CC trouvé
  const styleMot = (t) => {
    if (t.cc >= 0 && montres.includes(t.cc)) {
      const c = CAT[phrase.ccs[t.cc].cat]
      return { background: `${c.couleur}55`, boxShadow: `inset 0 -3px 0 ${c.couleur}`, color: '#1e1b3a' }
    }
    return undefined
  }

  // Dernier mot de chaque CC trouvé : on y accroche l'émoji
  const dernierMot = useMemo(() => {
    const d = {}
    for (const t of tokens) if (t.k === 'mot' && t.cc >= 0) d[t.cc] = t.id
    return d
  }, [tokens])

  const parfait = erreurs === 0 && !revele

  return (
    <div className="space-y-5">
      <div className="cc-parchemin rounded-3xl shadow-2xl px-5 sm:px-10 py-8 sm:py-12 text-slate-800">
        <p className="font-mono text-xs sm:text-sm tracking-[0.25em] text-rose-700/70 mb-5">
          🔎 {phrase.ccs.length > 1 ? `IL Y A ${phrase.ccs.length} CC À RETROUVER` : 'RETROUVE LE CC DANS LA PHRASE'}
        </p>
        <p key={secoue} className={`cc-mot text-3xl sm:text-5xl leading-[1.9] sm:leading-[1.8] ${message && !termine ? 'cc-tremble' : ''}`}>
          {tokens.map((t, n) => {
            if (t.k === 'esp') return <span key={n}>{t.t}</span>
            if (t.k === 'ponct') return <span key={n}>{t.t}</span>
            const choisi = selection.has(t.id)
            const montre = t.cc >= 0 && montres.includes(t.cc)
            return (
              <span key={n}>
                <button
                  type="button"
                  disabled={termine}
                  onClick={() => basculer(t.id)}
                  className={`rounded-xl px-1.5 -mx-0.5 transition-all ${
                    choisi ? 'bg-amber-300 text-slate-900 scale-105 shadow-md' : montre ? '' : termine ? '' : 'hover:bg-indigo-100 hover:-translate-y-0.5'
                  } ${termine ? 'cursor-default' : 'cursor-pointer'}`}
                  style={styleMot(t)}
                  aria-pressed={choisi}
                >
                  {t.t}
                </button>
                {montre && dernierMot[t.cc] === t.id && (
                  <span className="cc-pop inline-block text-2xl sm:text-3xl align-super ml-1" aria-hidden="true">
                    {CAT[phrase.ccs[t.cc].cat].emoji}
                  </span>
                )}
              </span>
            )
          })}
        </p>
      </div>

      {/* Réponses : une carte par CC trouvé */}
      <div className="space-y-3">
        {montres.map((i) => {
          const cc = phrase.ccs[i]
          const c = CAT[cc.cat]
          return (
            <div key={i} className="cc-pop rounded-2xl border-2 px-5 py-4 bg-white/95 text-slate-800 shadow-lg flex flex-wrap items-center gap-x-4 gap-y-2" style={{ borderColor: c.couleur }}>
              <span className="text-4xl" aria-hidden="true">
                {c.emoji}
              </span>
              <div className="min-w-0 flex-1">
                <p className="cc-mot text-xl sm:text-3xl font-semibold">« {cc.texte} »</p>
                <p className="text-base sm:text-xl text-slate-600">
                  est un <strong style={{ color: '#1e1b3a' }}>{libelleCC(cc.cat)}</strong> : il répond à la question <strong>{c.question}</strong>
                </p>
              </div>
              <PastilleCat cat={cc.cat} grande plein />
            </div>
          )
        })}
        {message && !termine && <Bulle ton="ko">{message}</Bulle>}
      </div>

      {/* Boutons */}
      <div className="flex flex-wrap items-center gap-3">
        {!termine ? (
          <>
            <button
              type="button"
              onClick={valider}
              disabled={!selection.size}
              className="inline-flex items-center gap-2 rounded-full bg-amber-400 hover:bg-amber-300 disabled:bg-white/10 disabled:text-white/30 text-slate-900 text-lg sm:text-xl font-black px-7 py-3 shadow-lg transition-colors"
            >
              <Search size={22} /> C’est ça !
            </button>
            <button
              type="button"
              onClick={() => setSelection(new Set())}
              disabled={!selection.size}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 text-white px-5 py-3 transition-colors"
            >
              <Eraser size={18} /> Effacer
            </button>
            {erreurs >= 2 && (
              <button type="button" onClick={montrer} className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 px-5 py-3 transition-colors">
                <Eye size={18} /> Montre-moi
              </button>
            )}
            <p className="text-white/50 text-sm sm:text-base">Clique sur les mots du CC, puis valide.</p>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onFini(parfait)}
            className="cc-pop inline-flex items-center gap-2 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-lg sm:text-xl font-black px-7 py-3 shadow-lg transition-colors"
          >
            Phrase suivante <ArrowRight size={22} />
          </button>
        )}
      </div>
    </div>
  )
}

export default function Retrouve({ cats }) {
  const [manche, setManche] = useState(() => tirerManche(PHRASES, cats, NB_PHRASES))
  const [idx, setIdx] = useState(0)
  const [reussis, setReussis] = useState(0)

  if (!manche.length) return <Bulle>Choisis au moins une catégorie de CC pour jouer.</Bulle>

  const rejouer = () => {
    setManche(tirerManche(PHRASES, cats, NB_PHRASES))
    setIdx(0)
    setReussis(0)
  }

  if (idx >= manche.length) return <FinDeManche reussis={reussis} total={manche.length} onRejouer={rejouer} />

  return (
    <div className="space-y-5">
      <Progression numero={idx} total={manche.length} reussis={reussis} />
      <PhraseRetrouve
        key={`${idx}-${manche[idx].id}`}
        phrase={manche[idx]}
        onFini={(parfait) => {
          if (parfait) setReussis((r) => r + 1)
          setIdx((i) => i + 1)
        }}
      />
    </div>
  )
}
