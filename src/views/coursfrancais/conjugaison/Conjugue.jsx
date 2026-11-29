import { useState } from 'react'
import { PRONOMS } from './verbes.js'
import { creerConjugue, decoupe, pronomLigne } from './logique.js'
import { Bulle, BoutonSuivant, Ecran, FinDeManche, Mot, Progression, useManche } from './ui.jsx'

// =============================================================
//  Volet « Conjugue » : le tableau d'un verbe. On touche une étiquette,
//  puis la ligne du pronom où elle va. Attendu : « Conjuguer à toutes
//  les personnes ».
// =============================================================
function Exercice({ ex, dernier, onFini }) {
  const { verbe } = ex
  const [restantes, setRestantes] = useState(ex.tuiles)
  const [placees, setPlacees] = useState(() => Array(6).fill(false))
  const [choix, setChoix] = useState(null) // id de l'étiquette touchée
  const [erreurs, setErreurs] = useState(0)
  const [ligneKo, setLigneKo] = useState(null)
  const [invite, setInvite] = useState(false)
  const fini = placees.every(Boolean)

  const toucherLigne = (i) => {
    if (placees[i] || fini) return
    const tuile = restantes.find((t) => t.id === choix)
    if (!tuile) {
      setInvite(true)
      return
    }
    setInvite(false)
    if (tuile.forme === verbe.formes[i]) {
      setPlacees((p) => p.map((x, k) => (k === i ? true : x)))
      setRestantes((r) => r.filter((t) => t.id !== tuile.id))
      setChoix(null)
      setLigneKo(null)
    } else {
      setErreurs((n) => n + 1)
      setLigneKo(i)
      setTimeout(() => setLigneKo(null), 500)
    }
  }

  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">Conjugue le verbe au présent de l’indicatif</p>
      <p className="cj-mot mt-1 text-center text-[clamp(1.8rem,6vh,3.5rem)] leading-tight font-bold text-amber-300">{verbe.inf}</p>

      <div className="mt-3 grid sm:grid-cols-2 gap-2 max-w-3xl mx-auto">
        {PRONOMS.map((p, i) => {
          const d = decoupe(verbe, i)
          return (
            <button
              key={i}
              type="button"
              onClick={() => toucherLigne(i)}
              className={`flex items-center gap-4 rounded-2xl border-[3px] px-3 sm:px-4 py-1.5 text-left transition-all ${ligneKo === i ? 'cj-tremble border-rose-400 bg-rose-500/15' : placees[i] ? 'border-green-400/60 bg-green-400/10' : choix !== null ? 'border-dashed border-cyan-300/70 hover:bg-cyan-300/15' : 'border-dashed border-white/25'}`}
            >
              <span className="cj-mot w-24 sm:w-28 shrink-0 text-[clamp(1.2rem,3.8vh,2rem)] text-white/80 font-semibold text-right">{pronomLigne(verbe, i, PRONOMS)}</span>
              {placees[i] ? (
                <span className="cj-pop text-[clamp(1.2rem,3.8vh,2rem)]">{d ? <Mot radical={d.radical} terminaison={d.terminaison} /> : <span className="cj-mot font-semibold text-green-200">{verbe.formes[i]}</span>}</span>
              ) : (
                <span className="text-[clamp(1.2rem,3.8vh,2rem)] text-white/25">…</span>
              )}
            </button>
          )
        })}
      </div>

      {!fini && (
        <>
          <p className="mt-3 text-center text-white/60">{choix === null ? 'Touche une étiquette…' : '… puis touche la ligne du bon pronom.'}</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {restantes.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => { setInvite(false); setChoix(t.id === choix ? null : t.id) }}
                aria-pressed={t.id === choix}
                className={`cj-mot rounded-2xl px-4 py-1.5 text-[clamp(1.2rem,3.8vh,2rem)] font-semibold border-[3px] transition-all ${t.id === choix ? 'bg-amber-300 border-amber-300 text-slate-900 scale-110 -rotate-2' : 'bg-white/10 border-white/30 hover:bg-white/20 hover:-translate-y-1'}`}
              >
                {t.forme}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="mt-3 space-y-3 min-h-[3rem]">
        {invite && !fini && <Bulle>Choisis d’abord une étiquette, puis touche la ligne où elle va.</Bulle>}
        {ligneKo !== null && <Bulle ton="ko">Cette forme ne va pas avec ce pronom. Regarde la terminaison !</Bulle>}
        {fini && (
          <>
            <Bulle ton="ok">
              Bravo ! Tableau complet pour <strong>{verbe.inf}</strong>.
              {verbe.note && <span className="block text-base text-green-800 mt-1">💡 {verbe.note}</span>}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(erreurs === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
    </Ecran>
  )
}

export default function Conjugue({ groupes }) {
  const m = useManche(() => creerConjugue(groupes, 3))
  if (m.fini) return <FinDeManche reussis={m.reussis} total={m.items.length} onRejouer={m.rejouer} />
  return (
    <div className="space-y-5">
      <Progression numero={m.i} total={m.items.length} reussis={m.reussis} />
      <Exercice key={m.i} ex={m.items[m.i]} dernier={m.i === m.items.length - 1} onFini={m.suivant} />
    </div>
  )
}
