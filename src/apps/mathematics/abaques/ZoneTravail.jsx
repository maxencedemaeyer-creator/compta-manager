import { useEffect, useRef, useState } from 'react'
import { Eraser, GripHorizontal, Trash2, X } from 'lucide-react'

// =============================================================
//  ZONE DE TRAVAIL
//  Un rectangle blanc, déplaçable par-dessus l'abaque (environ 1/6 de l'écran),
//  où l'on écrit à la main (doigt, stylet ou souris) pour prendre des notes.
//  - on la déplace en tirant sa barre du haut, on la redimensionne par le coin
//  - elle reste montée (cachée) quand on la ferme : les notes ne sont pas perdues
//  - `ouverte` : affichée ou non · `onFermer` : () => void
// =============================================================
const COULEURS = [
  ['#111827', 'Noir'],
  ['#dc2626', 'Rouge'],
  ['#2563eb', 'Bleu'],
]
const MIN = 160

function tailleDepart() {
  // environ 1/6 de la surface de l'écran : 40 % de large × 41 % de haut
  const l = typeof window === 'undefined' ? 1200 : window.innerWidth
  const h = typeof window === 'undefined' ? 800 : window.innerHeight
  const w = Math.max(MIN, Math.round(l * 0.4))
  const ht = Math.max(MIN, Math.round(h * 0.41))
  return { w, h: ht, x: Math.round(l * 0.3), y: Math.round(h * 0.45) }
}

export default function ZoneTravail({ ouverte, onFermer }) {
  const [boite, setBoite] = useState(tailleDepart)
  const [couleur, setCouleur] = useState(COULEURS[0][0])
  const [gomme, setGomme] = useState(false)
  const canvas = useRef(null)
  const traits = useRef([]) // { couleur, gomme, pts: [{x, y}] }
  const geste = useRef(null) // déplacement / redimensionnement / trait en cours

  // (Re)dessine tous les traits : nécessaire quand la taille change (le canvas est alors vidé)
  const tracer = (ctx, trait, depuis = 0) => {
    const { pts } = trait
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = trait.gomme ? 30 : 4
    ctx.strokeStyle = trait.couleur
    ctx.globalCompositeOperation = trait.gomme ? 'destination-out' : 'source-over'
    ctx.beginPath()
    ctx.moveTo(pts[Math.max(depuis - 1, 0)].x, pts[Math.max(depuis - 1, 0)].y)
    if (pts.length === 1) ctx.lineTo(pts[0].x + 0.01, pts[0].y)
    for (let i = Math.max(depuis, 1); i < pts.length; i += 1) ctx.lineTo(pts[i].x, pts[i].y)
    ctx.stroke()
    ctx.restore()
  }
  const toutRedessiner = () => {
    const c = canvas.current
    if (!c) return
    const dpr = window.devicePixelRatio || 1
    c.width = Math.round(boite.w * dpr)
    c.height = Math.round((boite.h - BARRE) * dpr)
    const ctx = c.getContext('2d')
    ctx.scale(dpr, dpr)
    traits.current.forEach((t) => tracer(ctx, t))
  }
  useEffect(toutRedessiner, [boite.w, boite.h]) // eslint-disable-line react-hooks/exhaustive-deps

  // Garder la zone dans l'écran si la fenêtre rétrécit
  useEffect(() => {
    const ajuster = () =>
      setBoite((b) => ({
        ...b,
        x: Math.min(Math.max(0, b.x), Math.max(0, window.innerWidth - Math.min(b.w, window.innerWidth))),
        y: Math.min(Math.max(0, b.y), Math.max(0, window.innerHeight - 44)),
      }))
    window.addEventListener('resize', ajuster)
    return () => window.removeEventListener('resize', ajuster)
  }, [])

  // ----- Déplacer / redimensionner -----
  const debutGeste = (type) => (e) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    geste.current = { type, x: e.clientX, y: e.clientY, boite }
  }
  const suiteGeste = (e) => {
    const g = geste.current
    if (!g) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y
    if (g.type === 'deplacer') {
      setBoite({
        ...g.boite,
        x: Math.min(Math.max(0, g.boite.x + dx), window.innerWidth - 80),
        y: Math.min(Math.max(0, g.boite.y + dy), window.innerHeight - BARRE),
      })
    } else {
      setBoite({ ...g.boite, w: Math.max(MIN, g.boite.w + dx), h: Math.max(MIN, g.boite.h + dy) })
    }
  }
  const finGeste = () => {
    geste.current = null
  }

  // ----- Écrire -----
  const pointDe = (e) => {
    const r = canvas.current.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const debutTrait = (e) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const trait = { couleur, gomme, pts: [pointDe(e)] }
    traits.current.push(trait)
    geste.current = { type: 'trait', trait }
    tracer(canvas.current.getContext('2d'), trait)
  }
  const suiteTrait = (e) => {
    const g = geste.current
    if (!g || g.type !== 'trait') return
    const avant = g.trait.pts.length
    g.trait.pts.push(pointDe(e))
    const ctx = canvas.current.getContext('2d')
    ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0)
    tracer(ctx, g.trait, avant)
  }
  const toutEffacer = () => {
    traits.current = []
    toutRedessiner()
  }

  const outil = (actif) =>
    `w-10 h-10 rounded-lg flex items-center justify-center transition active:scale-95 ${actif ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'}`

  return (
    <div
      className="fixed z-40 bg-white rounded-2xl border-2 border-slate-400 shadow-2xl overflow-hidden flex flex-col font-sans"
      style={{ left: boite.x, top: boite.y, width: boite.w, height: boite.h, display: ouverte ? 'flex' : 'none' }}
      role="dialog"
      aria-label="Zone de travail"
    >
      <div
        className="flex items-center gap-1.5 px-2 bg-slate-100 border-b border-slate-300 select-none"
        style={{ height: BARRE, touchAction: 'none' }}
      >
        <div
          className="flex-1 h-full flex items-center gap-2 cursor-grab active:cursor-grabbing text-slate-500 text-sm font-bold"
          style={{ touchAction: 'none' }}
          onPointerDown={debutGeste('deplacer')}
          onPointerMove={suiteGeste}
          onPointerUp={finGeste}
          onPointerCancel={finGeste}
        >
          <GripHorizontal size={20} /> Zone de travail
        </div>
        {COULEURS.map(([valeur, nom]) => (
          <button
            key={valeur}
            type="button"
            aria-label={nom}
            onClick={() => { setCouleur(valeur); setGomme(false) }}
            className={`w-8 h-8 rounded-full border-4 transition active:scale-90 ${!gomme && couleur === valeur ? 'border-violet-500' : 'border-white'}`}
            style={{ background: valeur, boxShadow: '0 0 0 1px #cbd5e1' }}
          />
        ))}
        <button type="button" aria-label="Gomme" aria-pressed={gomme} onClick={() => setGomme((g) => !g)} className={outil(gomme)}>
          <Eraser size={18} />
        </button>
        <button type="button" aria-label="Tout effacer" onClick={toutEffacer} className={outil(false)}>
          <Trash2 size={18} />
        </button>
        <button type="button" aria-label="Fermer la zone de travail" onClick={onFermer} className={outil(false)}>
          <X size={18} />
        </button>
      </div>

      <canvas
        ref={canvas}
        className="block cursor-crosshair"
        style={{ width: boite.w, height: boite.h - BARRE, touchAction: 'none' }}
        onPointerDown={debutTrait}
        onPointerMove={suiteTrait}
        onPointerUp={finGeste}
        onPointerCancel={finGeste}
      />

      <div
        className="absolute bottom-0 right-0 w-8 h-8 cursor-nwse-resize flex items-end justify-end p-1"
        style={{ touchAction: 'none' }}
        aria-label="Redimensionner"
        onPointerDown={debutGeste('taille')}
        onPointerMove={suiteGeste}
        onPointerUp={finGeste}
        onPointerCancel={finGeste}
      >
        <span className="w-4 h-4 border-r-4 border-b-4 border-slate-400 rounded-br" />
      </div>
    </div>
  )
}

const BARRE = 48 // hauteur de la barre d'outils (px)
