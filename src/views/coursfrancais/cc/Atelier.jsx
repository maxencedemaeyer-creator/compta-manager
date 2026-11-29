import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Plus, RotateCcw, Scissors } from 'lucide-react'
import { CAT, libelleCC } from './categories.js'
import { composerAtelier, texteAtelier } from './logique.js'
import { PHRASES_ATELIER } from './atelier.js'
import { BoutonLire, Fantome, useGlisser } from './ui.jsx'

// =============================================================
//  Volet « Atelier » : un visualiseur pour la classe.
//  - toucher un CC puis toucher une flèche ▾ (ou le glisser) = le déplacer ;
//  - « Retirer » = la phrase reste correcte sans lui ;
//  - toucher un CC de la réserve = l'ajouter à la phrase.
//  La ponctuation et les majuscules s'adaptent toutes seules.
// =============================================================
// Sur ordinateur en paysage : la phrase tient sur UNE ligne, d'une seule taille de police
// (la plus grande possible pour la largeur de l'écran). Ailleurs : retour à la ligne normal.
function useUneLigne(dep) {
  const cont = useRef(null)
  const inner = useRef(null)
  const [taille, setTaille] = useState(null)
  useLayoutEffect(() => {
    const mq = window.matchMedia('(orientation: landscape) and (min-width: 900px)')
    const calc = () => {
      if (!mq.matches || !cont.current || !inner.current) return setTaille(null)
      const MAX = 80
      inner.current.style.fontSize = `${MAX}px`
      const place = cont.current.clientWidth
      let t = MAX
      for (let k = 0; k < 4; k++) {
        const besoin = inner.current.getBoundingClientRect().width
        if (besoin <= place && k > 0) break
        t = Math.max(16, Math.floor((t * place) / besoin) - (k > 0 ? 1 : 0))
        inner.current.style.fontSize = `${t}px`
      }
      setTaille(t)
    }
    calc()
    const ro = new ResizeObserver(calc)
    ro.observe(cont.current)
    return () => ro.disconnect()
  }, [dep])
  return { cont, inner, taille }
}

function positionsDepart(prep) {
  let k = 0
  const res = []
  prep.ccs.forEach((cc) => {
    if (cc.actif === false || k >= 2) return // 2 CC au départ au maximum : plus lisible en classe
    const gap = cc.fin || k % 2 === 0 ? prep.n : 0
    res.push({ i: cc.i, gap: cc.places.includes(gap) ? gap : cc.places[0] })
    k++
  })
  return res
}

export default function Atelier() {
  const [num, setNum] = useState(0)
  const prep = PHRASES_ATELIER[num]
  const [positions, setPositions] = useState(() => positionsDepart(prep))
  const [selection, setSelection] = useState(null)

  const changer = (n) => {
    setNum(n)
    setPositions(positionsDepart(PHRASES_ATELIER[n]))
    setSelection(null)
  }

  const dansLaPhrase = (i) => positions.some((p) => p.i === i)

  // Déplace (ou ajoute) un CC à une place ; il passe après ceux déjà à cette place
  const placer = (i, gap) => {
    if (!prep.ccs[i].places.includes(gap)) return
    setPositions((ps) => [...ps.filter((p) => p.i !== i), { i, gap }])
    setSelection(null)
  }
  const retirer = (i) => {
    setPositions((ps) => ps.filter((p) => p.i !== i))
    setSelection(null)
  }
  const ajouter = (i) => {
    const cc = prep.ccs[i]
    const gap = cc.places.includes(prep.n) ? prep.n : cc.places[0]
    setPositions((ps) => [...ps, { i, gap }])
    setSelection(i)
  }

  const { glisse, props } = useGlisser({
    onDepot: (i, zone) => {
      if (zone.startsWith('g')) placer(i, Number(zone.slice(1)))
    },
    onTap: (i) => {
      if (!dansLaPhrase(i)) ajouter(i)
      else setSelection((s) => (s === i ? null : i))
    },
  })

  const elements = useMemo(() => composerAtelier(prep, positions), [prep, positions])
  const texte = texteAtelier(elements)
  const base = useMemo(() => texteAtelier(composerAtelier(prep, [])), [prep])
  const cible = glisse ? glisse.id : selection
  const gapActuel = cible !== null && cible !== undefined ? positions.find((p) => p.i === cible)?.gap : undefined
  const placesCible = cible !== null && cible !== undefined ? prep.ccs[cible].places.filter((g) => g !== gapActuel) : []

  const ligne = useUneLigne(`${texte}|${placesCible.join(',')}|${selection}`)

  const fente = (gap) => {
    if (!placesCible.includes(gap)) return null
    const survol = glisse?.zone === `g${gap}`
    return (
      <button
        key={`fente${gap}`}
        type="button"
        data-zone={`g${gap}`}
        onClick={() => selection !== null && placer(selection, gap)}
        className={`cc-brille inline-flex items-center justify-center align-middle mx-1 w-[1.1em] h-[1.1em] rounded-[0.3em] border-[3px] border-dashed text-[1em] leading-none transition-all ${
          survol ? 'bg-amber-300 border-amber-500 scale-110 text-slate-900' : 'border-indigo-500 bg-indigo-100 text-indigo-700'
        }`}
        style={{ '--cc-glow': '#6366f1aa' }}
        aria-label="Placer ici"
      >
        ▾
      </button>
    )
  }

  // Construction de la phrase, avec les fentes aux places autorisées
  let motsVus = 0
  const corps = []
  elements.forEach((e, n) => {
    if (e.k === 'virgule') return void corps.push(<span key={n}>,</span>)
    if (e.k === 'fin') {
      corps.push(fente(prep.n), <span key={n}>{e.t}</span>)
      return
    }
    if (e.k === 'mot') {
      corps.push(
        <Fragment key={n}>
          {fente(motsVus)}
          {n > 0 && ' '}
          <span>{e.t}</span>
        </Fragment>,
      )
      motsVus++
      return
    }
    const c = CAT[e.cat]
    corps.push(
      <Fragment key={`cc${e.i}`}>
        {n > 0 && ' '}
        <button
          type="button"
          {...props(e.i, e.t)}
          className={`cc-pop rounded-[0.35em] px-[0.3em] py-0 font-semibold text-slate-900 shadow-lg cursor-grab active:cursor-grabbing select-none transition-transform ${
            selection === e.i ? 'ring-4 ring-indigo-500 scale-105' : 'hover:-translate-y-0.5'
          } ${glisse?.id === e.i ? 'opacity-40' : ''}`}
          style={{ background: c.couleur }}
        >
          <span className="mr-[0.25em]" aria-hidden="true">
            {c.emoji}
          </span>
          {e.t}
        </button>
      </Fragment>,
    )
  })

  const choisi = selection !== null && dansLaPhrase(selection) ? prep.ccs[selection] : null
  const reserve = prep.ccs.filter((cc) => !dansLaPhrase(cc.i))

  return (
    <div className="space-y-5">
      {/* Choix de la phrase */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs sm:text-sm tracking-widest text-white/60 mr-1">PHRASE</span>
        {PHRASES_ATELIER.map((a, n) => (
          <button
            key={a.id}
            type="button"
            onClick={() => changer(n)}
            className={`w-10 h-10 rounded-full font-bold transition-colors ${n === num ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white/80 hover:bg-white/20'}`}
          >
            {n + 1}
          </button>
        ))}
        <button
          type="button"
          onClick={() => changer(num)}
          className="ml-auto inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 px-4 py-2 text-sm transition-colors"
        >
          <RotateCcw size={16} /> Remettre au départ
        </button>
      </div>

      {/* La phrase */}
      <div className="cc-parchemin rounded-3xl shadow-2xl px-5 sm:px-10 py-8 sm:py-12 text-slate-800">
        <p className="font-mono text-xs sm:text-sm tracking-[0.25em] text-rose-700/70 mb-5">🛠️ L’ATELIER : DÉPLACE, RETIRE, AJOUTE</p>
        <p ref={ligne.cont} className="cc-mot text-3xl sm:text-5xl leading-[2.2] sm:leading-[2.1] tab:text-base tab:leading-[1.9] tab:whitespace-nowrap">
          <span ref={ligne.inner} className="tab:inline-block" style={ligne.taille ? { fontSize: `${ligne.taille}px` } : undefined}>
            {corps}
          </span>
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <BoutonLire texte={texte} />
          {positions.length === 0 && <span className="text-slate-500">La phrase n’a plus aucun CC… et elle est toujours correcte !</span>}
        </div>
      </div>

      {/* Le CC choisi */}
      {choisi ? (
        <div className="cc-apparait rounded-2xl border-2 px-5 py-4 bg-white/95 text-slate-800 shadow-lg flex flex-wrap items-center gap-x-4 gap-y-3" style={{ borderColor: CAT[choisi.cat].couleur }}>
          <span className="text-4xl" aria-hidden="true">
            {CAT[choisi.cat].emoji}
          </span>
          <div className="min-w-0 flex-1">
            <p className="cc-mot text-xl sm:text-3xl font-semibold">« {choisi.texte} »</p>
            <p className="text-base sm:text-xl text-slate-600">
              {libelleCC(choisi.cat)} · <strong>{CAT[choisi.cat].question}</strong>
              {choisi.places.length > 1 ? ' — touche une flèche ▾ ou glisse-le pour le déplacer.' : ' — ce CC se place toujours à la fin.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => retirer(choisi.i)}
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold px-5 py-2.5 transition-colors"
          >
            <Scissors size={18} /> Retirer
          </button>
        </div>
      ) : (
        <p className="text-white/60 text-sm sm:text-base">Touche un CC de la phrase pour le déplacer ou le retirer.</p>
      )}

      {/* Réserve de CC */}
      <div>
        <p className="font-mono text-xs sm:text-sm tracking-widest text-white/60 mb-2">CC EN RÉSERVE (touche-les pour les ajouter)</p>
        <div className="flex flex-wrap gap-2.5 min-h-[3rem]">
          {reserve.length === 0 && <span className="text-white/40 italic">Tous les CC sont dans la phrase.</span>}
          {reserve.map((cc) => {
            const c = CAT[cc.cat]
            return (
              <button
                key={cc.i}
                type="button"
                {...props(cc.i, cc.texte)}
                className="cc-mot inline-flex items-center gap-2 rounded-2xl border-[3px] px-3 py-1.5 text-lg sm:text-2xl font-semibold text-white cursor-grab select-none hover:-translate-y-0.5 transition-transform"
                style={{ borderColor: c.couleur, background: `${c.couleur}22`, touchAction: 'none' }}
              >
                <Plus size={18} style={{ color: c.couleur }} />
                <span aria-hidden="true">{c.emoji}</span>
                {cc.texte}
              </button>
            )
          })}
        </div>
      </div>

      {/* Phrase de base */}
      <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-5 py-4 text-white/80">
        <p className="font-mono text-xs tracking-widest text-white/50 mb-1">LA PHRASE DE BASE, SANS AUCUN CC</p>
        <p className="cc-mot text-xl sm:text-3xl text-white">
          {base} <span aria-hidden="true">✅</span>
        </p>
        <p className="mt-1 text-sm text-white/50">Les CC apportent des précisions : on peut les ajouter, les déplacer ou les supprimer.</p>
      </div>
      <Fantome glisse={glisse} couleur={glisse ? CAT[prep.ccs[glisse.id].cat].couleur : undefined} />
    </div>
  )
}
