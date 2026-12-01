import { useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { NOMS_PERSONNES, PRONOMS } from './verbes.js'
import { analyserReponse, composer, creerEcris, decoupe } from './logique.js'
import { Bulle, BoutonSuivant, Ecran, FinDeManche, Legende, Mot, Progression, useManche } from './ui.jsx'

// =============================================================
//  Volet « Écris » : phrase à compléter, l'élève TAPE la forme du verbe
//  (« Tu (danser) …… sur la piste. »). Aide graduée : diagnostic de
//  l'erreur, puis le radical, puis la réponse à recopier.
//  Attendus : « Conjuguer à toutes les personnes », « Accorder le verbe
//  avec le sujet », « Distinguer le radical de la terminaison ».
// =============================================================
const ACCENTS = ['é', 'è', 'ê', 'ç', 'à', 'î', 'ï', 'ô', 'û']

function Conseil({ diag, ex }) {
  const sujet = ex.sujet.t
  switch (diag.type) {
    case 'vide':
      return 'Écris la forme du verbe dans la case.'
    case 'accent':
      return 'Presque ! Regarde bien les accents.'
    case 'infinitif':
      return (
        <>
          Tu as recopié l’infinitif. Conjugue le verbe avec le sujet <strong>« {sujet} »</strong>.
        </>
      )
    case 'personne':
      return (
        <>
          Cette forme va avec <strong>{PRONOMS[diag.personne]}</strong>. Ici, le sujet est <strong>« {sujet} »</strong> → <strong>{PRONOMS[ex.personne]}</strong>.
        </>
      )
    case 'terminaison':
      return (
        <>
          Le <span className="font-bold text-sky-700">radical</span> est bon ! Vérifie la <span className="font-bold text-amber-700">terminaison</span>.
        </>
      )
    default:
      return 'Pas encore. Trouve le radical, puis ajoute la terminaison qui va avec le sujet.'
  }
}

function Exercice({ ex, dernier, onFini }) {
  const [saisie, setSaisie] = useState('')
  const [essais, setEssais] = useState(0)
  const [diag, setDiag] = useState(null)
  const [ok, setOk] = useState(false)
  const champ = useRef(null)
  const phrase = composer(ex.sujet, ex.bonne, ex.comp)
  const d = decoupe(ex.verbe, ex.personne)
  const debut = d?.radical || ex.bonne.slice(0, Math.max(1, Math.ceil(ex.bonne.length / 2)))
  const revele = essais >= 3

  const verifier = (e) => {
    e?.preventDefault()
    if (ok) return
    const r = analyserReponse(ex, saisie)
    if (r.ok) {
      setOk(true)
      setDiag(null)
      return
    }
    setDiag(r)
    if (r.type !== 'vide') setEssais((n) => n + 1)
    champ.current?.focus()
  }

  const ajouter = (lettre) => {
    const el = champ.current
    if (!el || ok) return
    const a = el.selectionStart ?? saisie.length
    const b = el.selectionEnd ?? saisie.length
    setSaisie(saisie.slice(0, a) + lettre + saisie.slice(b))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(a + 1, a + 1)
    })
  }

  return (
    <Ecran>
      <p className="text-center text-white/60 text-base sm:text-lg">
        <strong className="text-amber-300">Écris</strong> le verbe entre parenthèses au présent de l’indicatif.
      </p>

      <form onSubmit={verifier} className="mt-4">
        <p className="cj-mot text-center text-[clamp(1.6rem,6vh,3.2rem)] leading-snug font-semibold flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          <span className={essais > 0 && !ok ? 'rounded-xl px-2 bg-cyan-400/25 underline decoration-cyan-300 decoration-4 underline-offset-8' : ''}>{phrase.avant}</span>
          <span className="text-amber-200/90 text-[0.7em]">({ex.verbe.inf})</span>
          {ok ? (
            <span className="cj-pop rounded-xl px-3 bg-green-400/20">{d ? <Mot radical={d.radical} terminaison={d.terminaison} /> : <span className="text-green-200">{ex.bonne}</span>}</span>
          ) : (
            <input
              ref={champ}
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="done"
              aria-label={`Forme du verbe ${ex.verbe.inf}`}
              placeholder="……"
              className={`cj-mot w-[5em] rounded-xl border-b-4 border-dashed px-3 py-0.5 text-center bg-white/10 text-white placeholder:text-white/30 outline-none focus:bg-white/15 focus:border-cyan-300 ${
                diag && diag.type !== 'vide' ? 'cj-tremble border-rose-400' : 'border-white/50'
              }`}
              key={essais}
            />
          )}
          <span>{phrase.apres}</span>
        </p>

        {!ok && (
          <>
            <div className="mt-4 flex flex-wrap justify-center gap-1.5" aria-label="Lettres accentuées">
              {ACCENTS.map((l) => (
                <button key={l} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => ajouter(l)} className="cj-mot w-10 h-10 rounded-lg bg-white/10 hover:bg-white/20 text-xl font-semibold">
                  {l}
                </button>
              ))}
            </div>
            <div className="mt-4 text-center">
              <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-cyan-300 hover:bg-cyan-200 text-slate-900 text-lg sm:text-xl font-bold px-7 py-2 shadow-lg transition-colors">
                <Check size={22} /> Vérifier
              </button>
            </div>
          </>
        )}
      </form>

      <div className="mt-4 space-y-3 min-h-[5rem]">
        {diag && !ok && (
          <Bulle ton="ko">
            <p>
              <Conseil diag={diag} ex={ex} />
            </p>
            {essais === 2 && (
              <p className="mt-1">
                Indice : ça commence par <strong className="cj-mot text-sky-700">{debut}…</strong>
              </p>
            )}
            {revele && (
              <p className="mt-1">
                La réponse est <strong className="cj-mot text-xl">{ex.bonne}</strong>. Recopie-la pour continuer.
              </p>
            )}
          </Bulle>
        )}
        {ok && (
          <>
            <Bulle ton="ok">
              <p>
                Sujet : <strong>« {ex.sujet.t} »</strong> → <strong>{PRONOMS[ex.personne]}</strong>, {NOMS_PERSONNES[ex.personne]}.
              </p>
              <p className="mt-1">
                {d ? (
                  <>
                    <Mot radical={d.radical} terminaison={d.terminaison} sombre={false} className="text-2xl" /> — radical <strong>{d.radical}-</strong>, terminaison <strong>-{d.terminaison || '(rien)'}</strong>
                  </>
                ) : (
                  <>
                    <strong className="cj-mot text-2xl">{ex.bonne}</strong> — verbe irrégulier, à connaître par cœur.
                  </>
                )}
              </p>
              {ex.verbe.note && <p className="text-base text-green-800 mt-1">💡 {ex.verbe.note}</p>}
            </Bulle>
            <div className="text-center">
              <BoutonSuivant onClick={() => onFini(essais === 0)} dernier={dernier} />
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

export default function Ecris({ groupes }) {
  const m = useManche(() => creerEcris(groupes, 8))
  if (m.fini) return <FinDeManche reussis={m.reussis} total={m.items.length} onRejouer={m.rejouer} />
  return (
    <div className="space-y-5">
      <Progression numero={m.i} total={m.items.length} reussis={m.reussis} />
      <Exercice key={m.i} ex={m.items[m.i]} dernier={m.i === m.items.length - 1} onFini={m.suivant} />
    </div>
  )
}
