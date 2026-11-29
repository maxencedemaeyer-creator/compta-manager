import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { CAT, CATEGORIES, libelleCC } from './categories.js'
import { composer, tirerManche } from './logique.js'
import { PHRASES } from './phrases.js'
import { Bulle, Fantome, FinDeManche, Progression, useGlisser } from './ui.jsx'

// =============================================================
//  Volet « Trie » : le CC est surligné dans la phrase ; l'élève le
//  glisse (ou le touche, puis touche la boîte) dans la bonne boîte.
//  Quand le CC est bien rangé, il est aspiré par la boîte et la phrase
//  se referme toute seule : « Je dors. » (la ponctuation reste avec la phrase).
// =============================================================
const NB_PHRASES = 8
const DUREE_SORTIE = 550

function Boite({ cat, contenu, etat, onChoisir, aTouche }) {
  const c = CAT[cat]
  const classe =
    etat === 'ok' ? 'cc-pop' : etat === 'ko' ? 'cc-tremble' : etat === 'indice' ? 'cc-brille' : etat === 'survol' ? 'scale-[1.04]' : ''
  return (
    <div
      data-zone={cat}
      onClick={onChoisir}
      className={`rounded-2xl border-[3px] p-3 min-h-[8.5rem] transition-all flex flex-col ${classe} ${aTouche ? 'cursor-pointer' : ''}`}
      style={{
        borderColor: etat === 'ko' ? '#f87171' : c.couleur,
        background: etat === 'survol' || etat === 'ok' ? `${c.couleur}40` : `${c.couleur}14`,
        '--cc-glow': `${c.couleur}cc`,
      }}
    >
      <p className="font-black text-base sm:text-lg leading-tight text-white flex items-center gap-2">
        <span className="text-2xl sm:text-3xl" aria-hidden="true">
          {c.emoji}
        </span>
        {libelleCC(cat)}
      </p>
      <p className="text-xs sm:text-sm mt-0.5" style={{ color: c.couleur }}>
        {c.question}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {contenu.map((t, i) => (
          <span key={i} className={`${i === contenu.length - 1 ? 'cc-pop' : ''} rounded-lg px-2 py-0.5 text-sm text-slate-900 font-medium`} style={{ background: c.couleur }}>
            {t}
          </span>
        ))}
      </div>
    </div>
  )
}

function PhraseTrie({ phrase, cats, rangees, onRanger, onFini }) {
  const [etats, setEtats] = useState(() => phrase.ccs.map(() => 'attente')) // attente | sortie | retire
  const [erreurs, setErreurs] = useState(0)
  const [erreursCC, setErreursCC] = useState(() => phrase.ccs.map(() => 0))
  const [selection, setSelection] = useState(null)
  const [message, setMessage] = useState(null)
  const [flash, setFlash] = useState(null) // { cat, type: 'ok' | 'ko' }
  const minuteries = useRef([])
  useEffect(() => () => minuteries.current.forEach(clearTimeout), [])

  const retires = useMemo(() => new Set(etats.flatMap((e, i) => (e === 'retire' ? [i] : []))), [etats])
  const segments = useMemo(() => composer(phrase, retires), [phrase, retires])
  const termine = etats.every((e) => e === 'retire')
  const attente = etats.some((e) => e === 'attente')

  const deposer = (i, cat) => {
    if (etats[i] !== 'attente') return
    const cc = phrase.ccs[i]
    if (cc.cat === cat) {
      setEtats((e) => e.map((x, k) => (k === i ? 'sortie' : x)))
      setSelection(null)
      setMessage(null)
      setFlash({ cat, type: 'ok' })
      onRanger(cat, cc.texte)
      minuteries.current.push(
        setTimeout(() => {
          setEtats((e) => e.map((x, k) => (k === i ? 'retire' : x)))
          setFlash(null)
        }, DUREE_SORTIE),
      )
    } else {
      setErreurs((n) => n + 1)
      setErreursCC((e) => e.map((x, k) => (k === i ? x + 1 : x)))
      setFlash({ cat, type: 'ko' })
      setMessage('Pas dans cette boîte ! Pose-toi la question : où ? quand ? comment ? pourquoi ?…')
      minuteries.current.push(setTimeout(() => setFlash(null), 600))
    }
  }

  const { glisse, props } = useGlisser({
    onDepot: (i, zone) => deposer(i, zone),
    onTap: (i) => {
      if (etats[i] === 'attente') setSelection((s) => (s === i ? null : i))
    },
  })

  // Après 2 erreurs sur un même CC, la bonne boîte brille
  const indice = (cat) => erreursCC.some((n, i) => n >= 2 && etats[i] === 'attente' && phrase.ccs[i].cat === cat)

  const etatBoite = (cat) => {
    if (flash?.cat === cat) return flash.type
    if (glisse?.zone === cat) return 'survol'
    if (indice(cat)) return 'indice'
    return 'repos'
  }

  const colonnes = cats.length <= 3 ? 'sm:grid-cols-3' : cats.length <= 5 ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'

  return (
    <div className="space-y-5">
      <div className="cc-parchemin rounded-3xl shadow-2xl px-5 sm:px-10 py-8 sm:py-12 text-slate-800">
        <p className="font-mono text-xs sm:text-sm tracking-[0.25em] text-rose-700/70 mb-5">
          🗂️ {termine ? 'LA PHRASE SANS SES CC' : phrase.ccs.length > 1 ? 'RANGE CHAQUE CC DANS SA BOÎTE' : 'RANGE LE CC DANS SA BOÎTE'}
        </p>
        {termine ? (
          <div className="cc-apparait">
            <p className="cc-mot text-3xl sm:text-5xl leading-[1.5] flex items-center flex-wrap gap-3">
              {segments.map((s) => s.texte).join('')}
              <span className="inline-flex w-10 h-10 rounded-full bg-green-500 text-white items-center justify-center" aria-hidden="true">
                <Check size={26} strokeWidth={3} />
              </span>
            </p>
            <p className="mt-4 text-lg sm:text-2xl text-slate-600">
              ✨ La phrase est <strong>toujours correcte</strong> sans son CC : un complément circonstanciel apporte des précisions, mais on peut le supprimer.
            </p>
          </div>
        ) : (
          <p className="cc-mot text-3xl sm:text-5xl leading-[2.1] sm:leading-[2]">
            {segments.map((s, n) => {
              if (s.cc === undefined) return <span key={n}>{s.texte}</span>
              if (etats[s.cc] !== 'attente') {
                return (
                  <span key={`cc${s.cc}`} className="cc-aspire rounded-2xl px-3 py-0.5 mx-0.5 bg-green-400 text-slate-900 font-semibold">
                    {s.texte}
                  </span>
                )
              }
              return (
                <button
                  key={`cc${s.cc}`}
                  type="button"
                  {...props(s.cc, s.texte)}
                  className={`rounded-2xl px-3 py-0.5 mx-0.5 bg-amber-300 text-slate-900 font-semibold shadow-lg cursor-grab active:cursor-grabbing select-none transition-transform ${
                    selection === s.cc ? 'ring-4 ring-indigo-500 scale-105' : 'hover:-translate-y-0.5'
                  } ${glisse?.id === s.cc ? 'opacity-40' : ''}`}
                  aria-label={`Complément circonstanciel : ${s.texte}`}
                >
                  {s.texte}
                </button>
              )
            })}
          </p>
        )}
      </div>

      {message && attente && <Bulle ton="ko">{message}</Bulle>}
      {!message && attente && (
        <p className="text-white/60 text-sm sm:text-base">
          Glisse le CC surligné dans la bonne boîte{selection !== null ? ' — ou touche maintenant la boîte !' : ' (ou touche-le, puis touche la boîte).'}
        </p>
      )}

      {/* Les boîtes */}
      <div className={`grid grid-cols-2 ${colonnes} gap-3`}>
        {CATEGORIES.filter((c) => cats.includes(c.id)).map((c) => (
          <Boite
            key={c.id}
            cat={c.id}
            contenu={rangees[c.id] || []}
            etat={etatBoite(c.id)}
            aTouche={selection !== null}
            onChoisir={() => {
              if (selection !== null) deposer(selection, c.id)
            }}
          />
        ))}
      </div>

      {termine && (
        <button
          type="button"
          onClick={() => onFini(erreurs === 0)}
          className="cc-pop inline-flex items-center gap-2 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-lg sm:text-xl font-black px-7 py-3 shadow-lg transition-colors"
        >
          Phrase suivante <ArrowRight size={22} />
        </button>
      )}
      <Fantome glisse={glisse} />
    </div>
  )
}

export default function Trie({ cats }) {
  const [manche, setManche] = useState(() => tirerManche(PHRASES, cats, NB_PHRASES))
  const [idx, setIdx] = useState(0)
  const [reussis, setReussis] = useState(0)
  const [rangees, setRangees] = useState({})

  if (!manche.length) return <Bulle>Choisis au moins une catégorie de CC pour jouer.</Bulle>

  const rejouer = () => {
    setManche(tirerManche(PHRASES, cats, NB_PHRASES))
    setIdx(0)
    setReussis(0)
    setRangees({})
  }

  if (idx >= manche.length) return <FinDeManche reussis={reussis} total={manche.length} onRejouer={rejouer} />

  return (
    <div className="space-y-5">
      <Progression numero={idx} total={manche.length} reussis={reussis} />
      <PhraseTrie
        key={`${idx}-${manche[idx].id}`}
        phrase={manche[idx]}
        cats={cats}
        rangees={rangees}
        onRanger={(cat, texte) => setRangees((r) => ({ ...r, [cat]: [...(r[cat] || []), texte] }))}
        onFini={(parfait) => {
          if (parfait) setReussis((r) => r + 1)
          setIdx((i) => i + 1)
        }}
      />
    </div>
  )
}
