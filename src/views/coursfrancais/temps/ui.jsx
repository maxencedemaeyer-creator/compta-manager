import { useEffect, useState } from 'react'
import { Maximize, Minimize, RotateCcw } from 'lucide-react'
import { NOM_AUX, NOM_TEMPS } from './donnees.js'
import { colle } from './logique.js'

// =============================================================
//  Petits composants partagés par les volets du jeu.
//  Code couleur : auxiliaire = rose, participe passé = vert,
//  verbe d'un temps simple = bleu.
// =============================================================
export const C_AUX = '#f472b6'
export const C_PP = '#a3e635'
export const C_SIMPLE = '#67e8f9'

export const STYLES = `
@keyframes tp-pop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: scale(1); } }
@keyframes tp-tremble { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-9px); } 40% { transform: translateX(8px); } 60% { transform: translateX(-6px); } 80% { transform: translateX(4px); } }
@keyframes tp-apparait { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: translateY(0); } }
@keyframes tp-balance { 0%,100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }
@keyframes tp-monte { 0% { transform: translateY(0) rotate(0); opacity: 0; } 15% { opacity: .25; } 85% { opacity: .25; } 100% { transform: translateY(-105vh) rotate(200deg); opacity: 0; } }
@keyframes tp-confetti { 0% { transform: translateY(-20px) rotate(0); opacity: 1; } 100% { transform: translateY(420px) rotate(540deg); opacity: 0; } }
.tp-pop { animation: tp-pop .45s cubic-bezier(.3,1.4,.5,1) both; }
.tp-tremble { animation: tp-tremble .45s ease both; }
.tp-apparait { animation: tp-apparait .5s ease both; }
.tp-balance { animation: tp-balance 3s ease-in-out infinite; display: inline-block; }
.tp-flottant { position: absolute; animation: tp-monte linear infinite; }
.tp-confetti { position: absolute; top: -10px; animation: tp-confetti 2.6s ease-in forwards; }
.tp-mot { font-family: Fraunces, Georgia, serif; }
.tp-papier { background-color: #fdf6e3; }
@media (prefers-reduced-motion: reduce) {
  .tp-pop, .tp-tremble, .tp-apparait, .tp-balance, .tp-flottant, .tp-confetti { animation: none; }
}
`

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
      className="w-11 h-11 shrink-0 rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors"
      aria-label={plein ? 'Quitter le plein écran' : 'Plein écran'}
    >
      <Icone size={20} />
    </button>
  )
}

// ---------- Une manche = une série d'exercices ----------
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

// Une manche complète : progression, exercice, écran de fin
export function Manche({ creer, Exercice }) {
  const m = useManche(creer)
  if (m.fini) return <FinDeManche reussis={m.reussis} total={m.items.length} onRejouer={m.rejouer} />
  return (
    <div className="space-y-4">
      <Progression numero={m.i} total={m.items.length} reussis={m.reussis} />
      <Exercice key={m.i} ex={m.items[m.i]} dernier={m.i === m.items.length - 1} onFini={m.suivant} />
    </div>
  )
}

export function Progression({ numero, total, reussis }) {
  return (
    <div className="flex items-center gap-3 text-white/80">
      <span className="font-mono text-xs sm:text-sm tracking-widest whitespace-nowrap">
        {Math.min(numero + 1, total)} / {total}
      </span>
      <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full rounded-full bg-gradient-to-r from-pink-400 to-lime-300 transition-all duration-500" style={{ width: `${(numero / total) * 100}%` }} />
      </div>
      <span className="text-sm font-semibold whitespace-nowrap">⭐ {reussis}</span>
    </div>
  )
}

const CONFETTIS = ['⏰', '⭐', '⌛', '✨', '🌟', '⏳', '🕰️']

export function FinDeManche({ reussis, total, onRejouer }) {
  const parfait = reussis === total
  const bien = reussis >= Math.ceil(total * 0.6)
  const titre = parfait ? 'Sans faute !' : bien ? 'Bravo !' : 'On recommence ?'
  const sous = parfait ? 'Tu maîtrises les temps simples et composés.' : bien ? 'Encore une partie pour viser le sans-faute ?' : 'Relis le mémo, puis relance une partie : tu vas y arriver !'
  return (
    <div className="relative overflow-hidden tp-papier rounded-3xl shadow-2xl text-slate-800 text-center px-6 py-8 sm:py-10 tp-pop">
      {parfait &&
        Array.from({ length: 16 }).map((_, i) => (
          <span key={i} className="tp-confetti text-2xl" style={{ left: `${(i * 6.4) % 96}%`, animationDelay: `${(i % 6) * 0.25}s` }} aria-hidden="true">
            {CONFETTIS[i % CONFETTIS.length]}
          </span>
        ))}
      <div className="text-6xl sm:text-7xl tp-balance" aria-hidden="true">
        {parfait ? '🏆' : bien ? '⏰' : '⌛'}
      </div>
      <h2 className="tp-mot mt-4 text-3xl sm:text-4xl font-bold text-indigo-950">{titre}</h2>
      <p className="mt-3 text-xl sm:text-2xl text-slate-600">
        <strong className="text-indigo-700">{reussis}</strong> sur {total} du premier coup
      </p>
      <p className="mt-2 text-slate-500">{sous}</p>
      <button type="button" onClick={onRejouer} autoFocus className="mt-8 inline-flex items-center gap-2 rounded-full bg-indigo-700 hover:bg-indigo-600 text-white text-lg font-bold px-7 py-3 shadow-lg transition-colors">
        <RotateCcw size={20} /> Rejouer (nouvelles phrases)
      </button>
    </div>
  )
}

export function Bulle({ ton = 'info', children }) {
  const styles = {
    ok: 'bg-green-100 text-green-950 border-green-300',
    ko: 'bg-rose-100 text-rose-950 border-rose-300',
    info: 'bg-indigo-50 text-indigo-950 border-indigo-200',
  }
  return <div className={`tp-apparait rounded-2xl border-2 px-4 py-2.5 text-base sm:text-lg ${styles[ton]}`}>{children}</div>
}

export function BoutonSuivant({ onClick, dernier }) {
  return (
    <button type="button" onClick={onClick} autoFocus className="tp-pop inline-flex items-center gap-2 rounded-full bg-amber-300 hover:bg-amber-200 text-slate-900 text-lg sm:text-xl font-bold px-8 py-2.5 shadow-lg transition-colors">
      {dernier ? 'Voir mon score' : 'Suivant'} →
    </button>
  )
}

// Cadre sombre d'un exercice
export function Ecran({ children }) {
  return <div className="rounded-3xl bg-[#141d44]/95 border border-white/15 shadow-2xl px-4 sm:px-8 py-4 sm:py-6">{children}</div>
}

// Grande phrase de l'exercice
export function Phrase({ children }) {
  return <p className="tp-mot text-center text-[clamp(1.6rem,6vh,3.2rem)] leading-snug font-semibold">{children}</p>
}

// Petit nom sous un morceau de la forme verbale
function Etiquette({ couleur, haut, bas }) {
  return (
    <span className="block font-sans text-[0.32em] leading-tight font-bold mt-1 whitespace-nowrap" style={{ color: couleur }}>
      {haut}
      {bas && <span className="block font-medium opacity-80">{bas}</span>}
    </span>
  )
}

// La phrase avec sa forme verbale.
//  devoile = false : le verbe est simplement encadré (on ne dit rien)
//  devoile = true  : auxiliaire en rose, participe en vert, avec leurs noms
export function FormeVerbale({ f, devoile, cacheTemps = false }) {
  const sep = colle(f.avant) ? '' : ' '
  if (!devoile) {
    const verbe = f.type === 'compose' ? `${f.aux} ${f.pp}` : f.v
    return (
      <Phrase>
        {f.avant}
        {sep}
        <span className="inline-block rounded-xl px-2 bg-amber-300/15 border-b-4 border-amber-300 text-amber-100">{verbe}</span> {f.apres}
      </Phrase>
    )
  }
  return (
    <Phrase>
      {f.avant}
      {sep}
      {f.type === 'compose' ? (
        <span className="inline-block sm:whitespace-nowrap">
          <span className="tp-pop inline-block align-top text-center rounded-xl px-2" style={{ color: C_AUX, background: `${C_AUX}22` }}>
            {f.aux}
            <Etiquette couleur={C_AUX} haut={`auxiliaire ${NOM_AUX[f.verbe.aux]}`} bas={NOM_TEMPS[f.tempsAux]} />
          </span>{' '}
          <span className="tp-pop inline-block align-top text-center rounded-xl px-2" style={{ color: C_PP, background: `${C_PP}22`, animationDelay: '.15s' }}>
            {f.pp}
            <Etiquette couleur={C_PP} haut="participe passé" bas={`de ${f.verbe.inf}`} />
          </span>
        </span>
      ) : (
        <span className="tp-pop inline-block align-top text-center rounded-xl px-2" style={{ color: C_SIMPLE, background: `${C_SIMPLE}22` }}>
          {f.v}
          <Etiquette couleur={C_SIMPLE} haut={f.piege ? `verbe ${NOM_AUX[f.piege]} tout seul` : 'un seul mot'} bas={cacheTemps ? null : NOM_TEMPS[f.temps]} />
        </span>
      )}{' '}
      {f.apres}
    </Phrase>
  )
}

// Bouton de réponse (bon / faux / neutre)
export function Choix({ etat, onClick, children, className = '' }) {
  const styles = {
    bon: 'tp-pop border-green-400 bg-green-400/25 text-green-100',
    faux: 'tp-tremble border-rose-400/60 bg-rose-500/15 text-rose-200/60 line-through',
    eteint: 'border-white/10 text-white/30',
    libre: 'border-white/30 bg-white/5 hover:bg-white/15 hover:-translate-y-1',
  }
  return (
    <button type="button" onClick={onClick} disabled={etat !== 'libre'} className={`rounded-2xl border-[3px] px-4 py-2.5 font-semibold transition-all ${styles[etat]} ${className}`}>
      {children}
    </button>
  )
}

// État d'un bouton de réponse selon ce qui a déjà été tenté
export const etatChoix = (o, bonne, fausses, ok) => (ok && o === bonne ? 'bon' : fausses.includes(o) ? 'faux' : ok ? 'eteint' : 'libre')
