import { useEffect, useState } from 'react'
import { Maximize, Minimize, RotateCcw } from 'lucide-react'

// =============================================================
//  Petits composants partagés par les quatre volets.
// =============================================================
export const COULEUR_RADICAL = '#7dd3fc'
export const COULEUR_TERMINAISON = '#fbbf24'

export const STYLES = `
@keyframes cj-pop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
@keyframes cj-tremble { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-9px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(4px); } }
@keyframes cj-apparait { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
@keyframes cj-brille { 0%,100% { box-shadow: 0 0 0 0 #fbbf24cc; } 50% { box-shadow: 0 0 0 10px transparent; } }
@keyframes cj-flotte { 0%,100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-8px) rotate(4deg); } }
@keyframes cj-etoiles { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .8; } 85% { opacity: .8; } 100% { transform: translateY(-105vh); opacity: 0; } }
@keyframes cj-confetti { 0% { transform: translateY(-20px) rotate(0); opacity: 1; } 100% { transform: translateY(420px) rotate(540deg); opacity: 0; } }
.cj-pop { animation: cj-pop .45s cubic-bezier(.3,1.4,.5,1) both; }
.cj-tremble { animation: cj-tremble .45s ease both; }
.cj-apparait { animation: cj-apparait .5s ease both; }
.cj-brille { animation: cj-brille 1.1s ease-in-out infinite; }
.cj-flotte { animation: cj-flotte 3.5s ease-in-out infinite; }
.cj-etoile { position: absolute; animation: cj-etoiles linear infinite; }
.cj-confetti { position: absolute; top: -10px; animation: cj-confetti 2.6s ease-in forwards; }
.cj-mot { font-family: Fraunces, Georgia, serif; }
.cj-papier {
  background-color: #fdf6e3;
  background-image: radial-gradient(ellipse at 20% 10%, rgba(180,120,40,.10), transparent 55%), radial-gradient(ellipse at 90% 90%, rgba(120,70,20,.12), transparent 50%);
}
@media (prefers-reduced-motion: reduce) {
  .cj-pop, .cj-tremble, .cj-apparait, .cj-brille, .cj-flotte, .cj-etoile, .cj-confetti { animation: none; }
}
`

// ---------- Un verbe coupé en deux : radical (bleu) + terminaison (jaune souligné) ----------
export function Mot({ radical, terminaison, className = '', sombre = true }) {
  return (
    <span className={`cj-mot font-semibold ${className}`}>
      <span style={{ color: sombre ? COULEUR_RADICAL : '#0369a1' }}>{radical}</span>
      <span className="underline decoration-4 underline-offset-4" style={{ color: sombre ? COULEUR_TERMINAISON : '#b45309', textDecorationColor: COULEUR_TERMINAISON }}>
        {terminaison}
      </span>
    </span>
  )
}

export function Legende() {
  return (
    <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm sm:text-base text-white/70">
      <span>
        <span className="font-bold" style={{ color: COULEUR_RADICAL }}>
          radical
        </span>{' '}
        = ce qui ne change (presque) pas
      </span>
      <span>
        <span className="font-bold underline decoration-2" style={{ color: COULEUR_TERMINAISON }}>
          terminaison
        </span>{' '}
        = la fin, qui change avec le sujet
      </span>
    </p>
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

// ---------- Une manche = une série d'exercices ----------
//  `creer` fabrique la liste. `suivant(premierCoup)` passe au suivant.
export function useManche(creer) {
  const [items, setItems] = useState(creer)
  const [i, setI] = useState(0)
  const [reussis, setReussis] = useState(0)
  return {
    items,
    i,
    reussis,
    fini: i >= items.length,
    suivant: (premierCoup) => {
      if (premierCoup) setReussis((r) => r + 1)
      setI((n) => n + 1)
    },
    rejouer: () => {
      setItems(creer())
      setI(0)
      setReussis(0)
    },
  }
}

export function Progression({ numero, total, reussis }) {
  return (
    <div className="flex items-center gap-3 text-white/80">
      <span className="font-mono text-xs sm:text-sm tracking-widest whitespace-nowrap">
        ÉTAPE {Math.min(numero + 1, total)}/{total}
      </span>
      <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 transition-all duration-500" style={{ width: `${(numero / total) * 100}%` }} />
      </div>
      <span className="text-sm font-semibold whitespace-nowrap">⭐ {reussis}</span>
    </div>
  )
}

const CONFETTIS = ['🚀', '⭐', '🪐', '✨', '🌟', '🛰️', '☄️', '🌙']

export function FinDeManche({ reussis, total, onRejouer }) {
  const parfait = reussis === total
  const bien = reussis >= Math.ceil(total * 0.6)
  const titre = parfait ? 'Mission parfaite !' : bien ? 'Bravo, astronaute !' : 'Mission à retenter'
  const sous = parfait ? 'Tu conjugues comme un pro de l’espace.' : bien ? 'Encore une mission pour atteindre la perfection ?' : 'Chaque astronaute s’entraîne : relance une mission !'
  return (
    <div className="relative overflow-hidden cj-papier rounded-3xl shadow-2xl text-slate-800 text-center px-6 py-10 sm:py-14 cj-pop">
      {parfait &&
        Array.from({ length: 16 }).map((_, i) => (
          <span key={i} className="cj-confetti text-2xl" style={{ left: `${(i * 6.4) % 96}%`, animationDelay: `${(i % 6) * 0.25}s` }} aria-hidden="true">
            {CONFETTIS[i % CONFETTIS.length]}
          </span>
        ))}
      <div className="text-6xl sm:text-7xl cj-flotte" aria-hidden="true">
        {parfait ? '🏆' : bien ? '🚀' : '🛰️'}
      </div>
      <h2 className="cj-mot mt-4 text-3xl sm:text-5xl font-bold text-indigo-950">{titre}</h2>
      <p className="mt-3 text-xl sm:text-2xl text-slate-600">
        <strong className="text-indigo-700">{reussis}</strong> sur {total} du premier coup
      </p>
      <p className="mt-2 text-slate-500">{sous}</p>
      <button type="button" onClick={onRejouer} className="mt-8 inline-flex items-center gap-2 rounded-full bg-indigo-700 hover:bg-indigo-600 text-white text-lg font-bold px-7 py-3 shadow-lg transition-colors">
        <RotateCcw size={20} /> Nouvelle mission
      </button>
    </div>
  )
}

export function Bulle({ ton = 'info', children }) {
  const styles = {
    ok: 'bg-green-100 text-green-900 border-green-300',
    ko: 'bg-rose-100 text-rose-900 border-rose-300',
    info: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  }
  return <div className={`cj-apparait rounded-2xl border-2 px-4 py-3 text-base sm:text-xl ${styles[ton]}`}>{children}</div>
}

export function BoutonSuivant({ onClick, dernier }) {
  return (
    <button type="button" onClick={onClick} autoFocus className="cj-pop inline-flex items-center gap-2 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-900 text-lg sm:text-xl font-bold px-7 py-3 shadow-lg transition-colors">
      {dernier ? 'Terminer' : 'Suivant'} →
    </button>
  )
}

// Cadre sombre d'un exercice
export function Ecran({ children }) {
  return <div className="rounded-3xl bg-white/[0.07] border border-white/15 shadow-2xl px-5 sm:px-10 py-7 sm:py-10">{children}</div>
}
