import { useState } from 'react'
import { PRONOMS } from './verbes.js'
import { creerDecoupe } from './logique.js'
import { Bulle, BoutonSuivant, Ecran, FinDeManche, Legende, Mot, Progression, useManche } from './ui.jsx'

// =============================================================
//  Volet « Découpe » : toucher la première lettre de la terminaison.
//  Attendu : « Distinguer le radical de la terminaison ».
// =============================================================
function Exercice({ ex, dernier, onFini }) {
  const [erreurs, setErreurs] = useState([])
  const [ok, setOk] = useState(false)
  const lettres = [...ex.forme]
  const coupe = [...ex.radical].length
  const pronom = ex.personne === 0 && /^[aeiouyhàâéèêëîïôöûüœ]/i.test(ex.forme) ? 'j’' : PRONOMS[ex.personne]

  const toucher = (k) => {
    if (ok) return
    if (k === coupe) setOk(true)
    else if (!erreurs.includes(k)) setErreurs((e) => [...e, k])
  }

  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        Touche la <strong className="text-amber-300">première lettre de la terminaison</strong>
      </p>
      <div className={`mt-4 flex flex-wrap items-end justify-center gap-y-3 ${pronom.endsWith('’') ? 'gap-x-0' : 'gap-x-4'}`}>
        <span className="cj-mot text-3xl sm:text-5xl text-white/70 font-semibold pb-1.5">{pronom}</span>
        <div className="flex items-end" role="group" aria-label={`Lettres du verbe ${ex.forme}`}>
          {lettres.map((l, k) => {
            const aide = erreurs.length >= 2 && k === coupe && !ok
            const terminaison = ok && k >= coupe
            const radical = ok && k < coupe
            return (
              <button
                key={k}
                type="button"
                onClick={() => toucher(k)}
                className={`cj-mot w-[1.15em] sm:w-[1.2em] py-1 text-[clamp(2rem,9vh,4.5rem)] font-semibold rounded-lg transition-all ${aide ? 'cj-brille' : ''} ${erreurs.includes(k) ? 'cj-tremble bg-rose-500/30 text-rose-200' : ''} ${
                  ok ? '' : 'hover:bg-white/15 hover:-translate-y-1'
                } ${terminaison ? 'text-amber-300 underline decoration-4 underline-offset-8 bg-amber-300/10' : radical ? 'text-sky-300' : erreurs.includes(k) ? '' : 'text-white'}`}
                style={ok && k === coupe ? { marginLeft: '.25em' } : undefined}
              >
                {l}
              </button>
            )
          })}
        </div>
      </div>
      <p className="mt-4 text-center text-white/50">
        verbe : <strong className="text-amber-200">{ex.verbe.inf}</strong>
      </p>

      <div className="mt-4 space-y-3 min-h-[5rem]">
        {erreurs.length > 0 && !ok && (
          <Bulle ton="ko">
            {erreurs.length >= 2 ? 'Regarde la lettre qui brille.' : 'Pas ici. La terminaison, c’est la fin du verbe : elle change quand le sujet change.'}
          </Bulle>
        )}
        {ok && (
          <>
            <Bulle ton="ok">
              <p>
                <Mot radical={ex.radical} terminaison={ex.terminaison} sombre={false} className="text-2xl" /> — radical <strong>{ex.radical}-</strong>, terminaison <strong>-{ex.terminaison}</strong>
              </p>
              {ex.verbe.note && <p className="text-base text-green-800 mt-1">💡 {ex.verbe.note}</p>}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(erreurs.length === 0)} dernier={dernier} />
            </div>
          </>
        )}
      </div>
      <div className="mt-2">
        <Legende />
      </div>
    </Ecran>
  )
}

export default function Decoupe({ groupes }) {
  const m = useManche(() => creerDecoupe(groupes, 8))
  if (m.fini) return <FinDeManche reussis={m.reussis} total={m.items.length} onRejouer={m.rejouer} />
  return (
    <div className="space-y-5">
      <Progression numero={m.i} total={m.items.length} reussis={m.reussis} />
      <Exercice key={m.i} ex={m.items[m.i]} dernier={m.i === m.items.length - 1} onFini={m.suivant} />
    </div>
  )
}
