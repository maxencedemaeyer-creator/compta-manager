import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { CAT, libelleCC } from './categories.js'
import { majuscule, tirerQuestions } from './logique.js'
import { ITEMS_COMPLETE } from './exercices.js'
import { Bulle, FinDeManche, PastilleCat, Progression } from './ui.jsx'

// =============================================================
//  Volet « Complète » : une phrase à trou et quatre propositions.
//   - « Complète avec un CC »        → trouve le groupe de mots qui est un CC
//   - « Complète avec un CC de … »   → trouve le CC de la bonne catégorie
// =============================================================
const NB_QUESTIONS = 8

function Question({ q, onFini }) {
  const [essais, setEssais] = useState([]) // textes déjà essayés (faux)
  const [reussi, setReussi] = useState(null) // choix correct une fois trouvé
  const [retour, setRetour] = useState(null)
  const [secoue, setSecoue] = useState(0)
  const { item } = q

  const afficher = (t) => (item.debut ? majuscule(t) : t)

  const choisir = (c) => {
    if (reussi || essais.includes(c.texte)) return
    if (c.bon) {
      setReussi(c)
      setRetour(null)
      return
    }
    setEssais((e) => [...e, c.texte])
    setSecoue((n) => n + 1)
    if (c.cat) {
      setRetour({
        ton: 'ko',
        texte: (
          <>
            « {c.texte} » est bien un CC, mais c’est un <strong>{libelleCC(c.cat)}</strong> {CAT[c.cat].emoji} ({CAT[c.cat].question}). Cherche autre chose !
          </>
        ),
      })
    } else {
      setRetour({
        ton: 'ko',
        texte: <>{c.pourquoi ? `« ${c.texte} » : ${c.pourquoi}` : `« ${c.texte} » n’est pas un CC : il ne répond à aucune question du détective (Où ? Quand ? Comment ? Pourquoi ?…).`}</>,
      })
    }
  }

  const consigne =
    q.mode === 'cc' ? (
      <>Complète avec un <strong className="text-amber-300">complément circonstanciel</strong></>
    ) : (
      <>
        Complète avec un <strong style={{ color: CAT[q.cible].couleur }}>{libelleCC(q.cible)}</strong> <span aria-hidden="true">{CAT[q.cible].emoji}</span>
        <span className="block sm:inline sm:ml-3 text-white/60 text-lg sm:text-2xl">({CAT[q.cible].question})</span>
      </>
    )

  const partieTrou = reussi ? (
    <span className="cc-pop inline-block rounded-2xl px-3 py-0.5 text-slate-900 font-semibold" style={{ background: `${CAT[reussi.cat].couleur}` }}>
      {afficher(reussi.texte)}
    </span>
  ) : (
    <span className="inline-block min-w-[6ch] sm:min-w-[9ch] border-b-[5px] border-dashed border-rose-400 align-baseline mx-1">&nbsp;</span>
  )

  return (
    <div className="space-y-5">
      <p className="text-xl sm:text-3xl font-bold text-white leading-snug">
        <span aria-hidden="true">✏️ </span>
        {consigne}
      </p>

      <div className="cc-parchemin rounded-3xl shadow-2xl px-5 sm:px-10 py-8 sm:py-12 text-slate-800">
        <p key={secoue} className={`cc-mot text-3xl sm:text-5xl leading-[1.9] ${retour && !reussi ? 'cc-tremble' : ''}`}>
          {item.avant}
          {partieTrou}
          {item.apres}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
        {q.choix.map((c) => {
          const rate = essais.includes(c.texte)
          const bon = reussi && c.bon
          const fige = reussi && !c.bon
          return (
            <button
              key={c.texte}
              type="button"
              onClick={() => choisir(c)}
              disabled={rate || !!reussi}
              className={`cc-mot rounded-2xl border-[3px] px-5 py-4 text-xl sm:text-3xl font-semibold text-left transition-all ${
                bon
                  ? 'border-green-400 bg-green-400/25 text-white scale-[1.03]'
                  : rate
                    ? 'border-rose-400/50 bg-rose-500/10 text-white/35 line-through'
                    : fige
                      ? 'border-white/10 bg-white/[0.03] text-white/30'
                      : 'border-white/25 bg-white/10 text-white hover:bg-white/20 hover:-translate-y-0.5 cursor-pointer'
              }`}
            >
              {afficher(c.texte)}
            </button>
          )
        })}
      </div>

      {retour && !reussi && <Bulle ton={retour.ton}>{retour.texte}</Bulle>}

      {reussi && (
        <div className="space-y-4">
          <Bulle ton="ok">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Bravo ! « {reussi.texte} » est un <strong>{libelleCC(reussi.cat)}</strong> : il répond à la question <strong>{CAT[reussi.cat].question}</strong>
              </span>
              <PastilleCat cat={reussi.cat} plein />
            </div>
          </Bulle>
          <button
            type="button"
            onClick={() => onFini(essais.length === 0)}
            className="cc-pop inline-flex items-center gap-2 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-lg sm:text-xl font-black px-7 py-3 shadow-lg transition-colors"
          >
            Question suivante <ArrowRight size={22} />
          </button>
        </div>
      )}
    </div>
  )
}

export default function Completer({ cats }) {
  const [questions, setQuestions] = useState(() => tirerQuestions(ITEMS_COMPLETE, cats, NB_QUESTIONS))
  const [idx, setIdx] = useState(0)
  const [reussis, setReussis] = useState(0)

  if (!questions.length) return <Bulle>Choisis au moins une catégorie de CC pour jouer.</Bulle>

  const rejouer = () => {
    setQuestions(tirerQuestions(ITEMS_COMPLETE, cats, NB_QUESTIONS))
    setIdx(0)
    setReussis(0)
  }

  if (idx >= questions.length) return <FinDeManche reussis={reussis} total={questions.length} onRejouer={rejouer} texteReussis="du premier coup" />

  return (
    <div className="space-y-5">
      <Progression numero={idx} total={questions.length} reussis={reussis} />
      <Question
        key={idx}
        q={questions[idx]}
        onFini={(parfait) => {
          if (parfait) setReussis((r) => r + 1)
          setIdx((i) => i + 1)
        }}
      />
    </div>
  )
}
