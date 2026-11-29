import { useCallback, useEffect, useRef, useState } from 'react'
import { Maximize, Minimize, RotateCcw, Volume2 } from 'lucide-react'
import { CAT, libelleCC } from './categories.js'

// =============================================================
//  Petits composants partagés par les quatre volets.
// =============================================================

export const STYLES = `
@keyframes cc-pop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
@keyframes cc-tremble { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-9px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(4px); } }
@keyframes cc-aspire { 0% { max-width: 30em; opacity: 1; transform: scale(1); } 60% { opacity: .9; transform: scale(1.12); } 100% { max-width: 0; opacity: 0; transform: scale(.2); padding-left: 0; padding-right: 0; margin-left: 0; margin-right: 0; } }
@keyframes cc-apparait { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
@keyframes cc-brille { 0%,100% { box-shadow: 0 0 0 0 var(--cc-glow, #fbbf24aa); } 50% { box-shadow: 0 0 0 10px transparent; } }
@keyframes cc-flotte { 0%,100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-7px) rotate(4deg); } }
@keyframes cc-confetti { 0% { transform: translateY(-20px) rotate(0); opacity: 1; } 100% { transform: translateY(420px) rotate(540deg); opacity: 0; } }
.cc-pop { animation: cc-pop .45s cubic-bezier(.3,1.4,.5,1) both; }
.cc-tremble { animation: cc-tremble .45s ease both; }
.cc-aspire { animation: cc-aspire .55s ease-in forwards; overflow: hidden; white-space: nowrap; display: inline-block; vertical-align: bottom; }
.cc-apparait { animation: cc-apparait .5s ease both; }
.cc-brille { animation: cc-brille 1.1s ease-in-out infinite; }
.cc-flotte { animation: cc-flotte 3.5s ease-in-out infinite; }
.cc-confetti { position: absolute; top: -10px; animation: cc-confetti 2.6s ease-in forwards; }
.cc-parchemin {
  background-color: #fdf6e3;
  background-image: radial-gradient(ellipse at 20% 10%, rgba(180,120,40,.10), transparent 55%), radial-gradient(ellipse at 90% 90%, rgba(120,70,20,.12), transparent 50%);
}
.cc-mot { font-family: Fraunces, Georgia, serif; }
@media (prefers-reduced-motion: reduce) {
  .cc-pop, .cc-tremble, .cc-aspire, .cc-apparait, .cc-brille, .cc-flotte, .cc-confetti { animation: none; }
  .cc-aspire { display: none; }
}
`

// ---------- Pastille d'une catégorie : toujours le même émoji, la même couleur ----------
export function PastilleCat({ cat, avecQuestion = false, grande = false, plein = false }) {
  const c = CAT[cat]
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-bold whitespace-nowrap ${grande ? 'px-4 py-1.5 text-lg sm:text-xl' : 'px-2.5 py-0.5 text-sm'}`}
      style={plein ? { background: c.couleur, color: '#1e1b3a' } : { background: `${c.couleur}26`, color: c.couleur, border: `1.5px solid ${c.couleur}88` }}
    >
      <span aria-hidden="true">{c.emoji}</span>
      {libelleCC(cat)}
      {avecQuestion && <span className="font-medium opacity-80">· {c.question}</span>}
    </span>
  )
}

// ---------- Plein écran (pour projeter) ----------
export function BoutonPleinEcran() {
  const [plein, setPlein] = useState(false)
  useEffect(() => {
    const maj = () => setPlein(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', maj)
    return () => document.removeEventListener('fullscreenchange', maj)
  }, [])
  if (typeof document === 'undefined' || !document.documentElement.requestFullscreen) return null
  const Icone = plein ? Minimize : Maximize
  return (
    <button
      type="button"
      onClick={() => (plein ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
      className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
      aria-label={plein ? 'Quitter le plein écran' : 'Plein écran'}
    >
      <Icone size={20} />
    </button>
  )
}

// ---------- Lecture à voix haute (si le navigateur sait le faire) ----------
export function BoutonLire({ texte, className = '' }) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null
  const lire = () => {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(texte)
    u.lang = 'fr-FR'
    u.rate = 0.9
    window.speechSynthesis.speak(u)
  }
  return (
    <button
      type="button"
      onClick={lire}
      className={`inline-flex items-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-4 py-2 transition-colors ${className}`}
    >
      <Volume2 size={18} /> Lire la phrase
    </button>
  )
}

// ---------- Glisser-déposer (souris, doigt, tableau tactile) ----------
//  Un élément glissable reçoit `props(id, texte)`. Les zones d'arrivée portent data-zone="…".
//  Un simple clic/tap appelle onTap(id) : on peut aussi « toucher puis toucher la zone ».
export function useGlisser({ onDepot, onTap }) {
  const [glisse, setGlisse] = useState(null)
  const etat = useRef(null)
  const cb = useRef({ onDepot, onTap })
  cb.current = { onDepot, onTap }

  const zoneSous = (x, y) => document.elementFromPoint(x, y)?.closest?.('[data-zone]')?.getAttribute('data-zone') || null

  const props = useCallback(
    (id, texte) => ({
      style: { touchAction: 'none' },
      onPointerDown: (e) => {
        if (e.button !== undefined && e.button !== 0) return
        e.currentTarget.setPointerCapture?.(e.pointerId)
        etat.current = { id, texte, x0: e.clientX, y0: e.clientY, bouge: false }
      },
      onPointerMove: (e) => {
        const s = etat.current
        if (!s) return
        if (!s.bouge && Math.hypot(e.clientX - s.x0, e.clientY - s.y0) < 8) return
        s.bouge = true
        setGlisse({ id: s.id, texte: s.texte, x: e.clientX, y: e.clientY, zone: zoneSous(e.clientX, e.clientY) })
      },
      onPointerUp: (e) => {
        const s = etat.current
        etat.current = null
        if (!s) return
        setGlisse(null)
        if (s.bouge) {
          const zone = zoneSous(e.clientX, e.clientY)
          if (zone) cb.current.onDepot(s.id, zone)
        } else cb.current.onTap(s.id)
      },
      onPointerCancel: () => {
        etat.current = null
        setGlisse(null)
      },
      // clavier (Entrée / Espace) : pas de pointeur, donc detail === 0
      onClick: (e) => {
        if (e.detail === 0) cb.current.onTap(id)
      },
    }),
    [],
  )
  return { glisse, props }
}

// Le « fantôme » qui suit le doigt pendant le glissement
export function Fantome({ glisse, couleur = '#fcd34d' }) {
  if (!glisse) return null
  return (
    <div
      className="cc-mot fixed z-50 pointer-events-none rounded-2xl px-4 py-2 text-xl sm:text-2xl font-semibold shadow-2xl text-slate-900"
      style={{ left: glisse.x, top: glisse.y, transform: 'translate(-50%, -60%) rotate(-3deg) scale(1.05)', background: couleur }}
    >
      {glisse.texte}
    </div>
  )
}

// ---------- Barre de progression d'une manche ----------
export function Progression({ numero, total, reussis }) {
  return (
    <div className="flex items-center gap-3 text-white/80">
      <span className="font-mono text-xs sm:text-sm tracking-widest whitespace-nowrap">
        DOSSIER {Math.min(numero + 1, total)}/{total}
      </span>
      <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-rose-400 transition-all duration-500" style={{ width: `${(numero / total) * 100}%` }} />
      </div>
      <span className="text-sm font-semibold whitespace-nowrap">🔎 {reussis}</span>
    </div>
  )
}

// ---------- Fin de manche ----------
const CONFETTIS = ['🔍', '⭐', '🗝️', '🕯️', '🎩', '✨', '🔎', '📜']

export function FinDeManche({ reussis, total, onRejouer, texteReussis = 'du premier coup' }) {
  const parfait = reussis === total
  const bien = reussis >= Math.ceil(total * 0.6)
  const titre = parfait ? 'Enquête résolue, sans une erreur !' : bien ? 'Bravo, inspecteur !' : 'Dossier classé… pour cette fois'
  const sous = parfait
    ? 'Le manoir n’a plus aucun secret pour toi.'
    : bien
      ? 'Tu as de l’œil. Encore une enquête pour devenir imbattable ?'
      : 'Chaque détective s’entraîne : relance une enquête !'
  return (
    <div className="relative overflow-hidden cc-parchemin rounded-3xl shadow-2xl text-slate-800 text-center px-6 py-10 sm:py-14 cc-pop">
      {parfait &&
        Array.from({ length: 16 }).map((_, i) => (
          <span key={i} className="cc-confetti text-2xl" style={{ left: `${(i * 6.4) % 96}%`, animationDelay: `${(i % 6) * 0.25}s` }} aria-hidden="true">
            {CONFETTIS[i % CONFETTIS.length]}
          </span>
        ))}
      <div className="text-6xl sm:text-7xl cc-flotte" aria-hidden="true">
        {parfait ? '🏆' : bien ? '🕵️' : '🔦'}
      </div>
      <h2 className="cc-mot mt-4 text-3xl sm:text-5xl font-bold text-indigo-950">{titre}</h2>
      <p className="mt-3 text-xl sm:text-2xl text-slate-600">
        <strong className="text-indigo-700">{reussis}</strong> sur {total} {texteReussis}
      </p>
      <p className="mt-2 text-slate-500">{sous}</p>
      <button
        type="button"
        onClick={onRejouer}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-indigo-700 hover:bg-indigo-600 text-white text-lg font-bold px-7 py-3 shadow-lg transition-colors"
      >
        <RotateCcw size={20} /> Nouvelle enquête
      </button>
    </div>
  )
}

// Message en dessous d'une phrase (bon / mauvais / info)
export function Bulle({ ton = 'info', children }) {
  const styles = {
    ok: 'bg-green-100 text-green-900 border-green-300',
    ko: 'bg-rose-100 text-rose-900 border-rose-300',
    info: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  }
  return <div className={`cc-apparait rounded-2xl border-2 px-4 py-3 text-base sm:text-xl ${styles[ton]}`}>{children}</div>
}
