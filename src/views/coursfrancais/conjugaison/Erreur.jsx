import { useState } from 'react'
import { NOMS_PERSONNES, PRONOMS } from './verbes.js'
import { composer, creerErreur } from './logique.js'
import { Bulle, BoutonSuivant, Ecran, FinDeManche, Progression, useManche } from './ui.jsx'

// =============================================================
//  Volet « Chasse l'erreur » : 4 phrases avec le même verbe, une seule
//  est mal conjuguée. Attendu : « Accorder le verbe avec le sujet »
//  et « Respecter le système de conjugaison ».
// =============================================================
function Exercice({ ex, dernier, onFini }) {
  const [fausses, setFausses] = useState([])
  const [ok, setOk] = useState(false)

  const toucher = (k) => {
    if (ok || fausses.includes(k)) return
    if (ex.phrases[k].faux) setOk(true)
    else setFausses((f) => [...f, k])
  }
  const cible = ex.phrases[ex.cible]

  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        Une seule phrase est <strong className="text-rose-300">mal conjuguée</strong>. Verbe : <strong className="text-amber-200 text-xl sm:text-2xl">{ex.verbe.inf}</strong>
      </p>
      <div className="mt-4 grid gap-2">
        {ex.phrases.map((p, k) => {
          const ph = composer(p.sujet, p.forme, p.comp)
          const faux = fausses.includes(k)
          const trouvee = ok && k === ex.cible
          return (
            <button
              key={k}
              type="button"
              onClick={() => toucher(k)}
              disabled={ok || faux}
              className={`cj-mot text-left rounded-2xl border-[3px] px-4 py-2 text-[clamp(1.3rem,4.6vh,2.4rem)] font-semibold transition-all ${
                trouvee ? 'cj-pop border-rose-400 bg-rose-500/20' : faux ? 'cj-tremble border-green-400/50 bg-green-400/10' : ok ? 'border-white/10 text-white/40' : 'border-white/25 bg-white/5 hover:bg-white/15 hover:-translate-y-0.5'
              }`}
            >
              {ph.avant}
              {ph.elide ? '' : ' '}
              <span className={trouvee ? 'text-rose-300 line-through decoration-4' : faux ? 'text-green-300' : ''}>{ph.verbe}</span> {ph.apres}
              {trouvee && <span className="ml-3 text-green-300 no-underline">→ {p.juste}</span>}
            </button>
          )
        })}
      </div>

      <div className="mt-4 space-y-3 min-h-[3rem]">
        {fausses.length > 0 && !ok && <Bulle ton="ko">Cette phrase est correcte (le verbe est bien accordé avec son sujet). Cherche encore !</Bulle>}
        {ok && (
          <>
            <Bulle ton="ok">
              <p>
                Bien vu ! Avec « <strong>{cible.sujet.t}</strong> » ({PRONOMS[cible.personne]}, {NOMS_PERSONNES[cible.personne]}), il faut <strong>{cible.juste}</strong>, pas « {cible.forme} ».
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

export default function Erreur({ groupes }) {
  const m = useManche(() => creerErreur(groupes, 6))
  if (m.fini) return <FinDeManche reussis={m.reussis} total={m.items.length} onRejouer={m.rejouer} />
  return (
    <div className="space-y-5">
      <Progression numero={m.i} total={m.items.length} reussis={m.reussis} />
      <Exercice key={m.i} ex={m.items[m.i]} dernier={m.i === m.items.length - 1} onFini={m.suivant} />
    </div>
  )
}
