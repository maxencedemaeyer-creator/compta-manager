import { useState } from 'react'
import { NOMS_PERSONNES, PRONOMS } from './verbes.js'
import { composer, creerChoisis, decoupe } from './logique.js'
import { Bulle, BoutonSuivant, Ecran, FinDeManche, Mot, Progression, useManche } from './ui.jsx'

// =============================================================
//  Volet « Choisis » : phrase à trou. L'élève choisit la bonne forme
//  du verbe (accord avec le sujet). Après une erreur, le sujet est
//  souligné pour l'aider. Attendu : « Accorder le verbe avec le sujet ».
// =============================================================
function Exercice({ ex, dernier, onFini }) {
  const [fausses, setFausses] = useState([])
  const [ok, setOk] = useState(false)
  const phrase = composer(ex.sujet, ex.bonne, ex.comp)
  const aide = fausses.length > 0 || ok
  const d = decoupe(ex.verbe, ex.personne)

  const choisir = (forme) => {
    if (ok || fausses.includes(forme)) return
    if (forme === ex.bonne) setOk(true)
    else setFausses((f) => [...f, forme])
  }

  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        Verbe : <strong className="text-amber-200 text-xl sm:text-2xl">{ex.verbe.inf}</strong> · présent de l’indicatif
      </p>
      <p className="cj-mot mt-3 text-center text-[clamp(1.6rem,6vh,3.2rem)] leading-tight font-semibold">
        <span className={aide ? 'rounded-xl px-2 py-0.5 bg-cyan-400/25 underline decoration-cyan-300 decoration-4 underline-offset-8' : ''}>{phrase.avant}</span>
        {phrase.elide ? '' : ' '}
        <span className={`inline-block min-w-[3.5em] rounded-xl px-3 mx-1 ${ok ? 'cj-pop bg-green-400/25 text-green-200' : 'border-b-4 border-dashed border-white/50 text-transparent'}`}>{ok ? ex.bonne : '…'}</span>{' '}
        {phrase.apres}
      </p>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {ex.options.map((o) => {
          const faux = fausses.includes(o)
          const bon = ok && o === ex.bonne
          return (
            <button
              key={o}
              type="button"
              onClick={() => choisir(o)}
              disabled={faux || ok}
              className={`cj-mot rounded-2xl border-[3px] px-4 py-2.5 text-[clamp(1.4rem,4.5vh,2.5rem)] font-semibold transition-all ${
                bon ? 'cj-pop border-green-400 bg-green-400/25 text-green-100' : faux ? 'cj-tremble border-rose-400/60 bg-rose-500/15 text-rose-200/60 line-through' : ok ? 'border-white/10 text-white/30' : 'border-white/30 bg-white/5 hover:bg-white/15 hover:-translate-y-1'
              }`}
            >
              {o}
            </button>
          )
        })}
      </div>

      <div className="mt-4 space-y-3 min-h-[5rem]">
        {fausses.length > 0 && !ok && <Bulle ton="ko">Pas tout à fait. Cherche le <strong>sujet</strong> (il est souligné) : à quelle personne est-il ?</Bulle>}
        {ok && (
          <>
            <Bulle ton="ok">
              <p>
                Sujet : <strong>« {ex.sujet.t} »</strong> → <strong>{PRONOMS[ex.personne]}</strong>, {NOMS_PERSONNES[ex.personne]}.
              </p>
              <p className="mt-1">
                {d ? <Mot radical={d.radical} terminaison={d.terminaison} sombre={false} className="text-2xl" /> : <strong className="cj-mot text-2xl">{ex.bonne}</strong>}
                {ex.verbe.note && <span className="block text-base text-green-800 mt-1">💡 {ex.verbe.note}</span>}
              </p>
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(fausses.length === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
    </Ecran>
  )
}

export default function Choisis({ groupes }) {
  const m = useManche(() => creerChoisis(groupes, 8))
  if (m.fini) return <FinDeManche reussis={m.reussis} total={m.items.length} onRejouer={m.rejouer} />
  return (
    <div className="space-y-5">
      <Progression numero={m.i} total={m.items.length} reussis={m.reussis} />
      <Exercice key={m.i} ex={m.items[m.i]} dernier={m.i === m.items.length - 1} onFini={m.suivant} />
    </div>
  )
}
