import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Boxes, Search, SlidersHorizontal, TextCursorInput, Wrench } from 'lucide-react'
import { CATEGORIES, CATS_PAR_DEFAUT, NIVEAUX } from './categories.js'
import { STYLES, BoutonPleinEcran } from './ui.jsx'
import Retrouve from './Retrouve.jsx'
import Trie from './Trie.jsx'
import Completer from './Completer.jsx'
import Atelier from './Atelier.jsx'

// =============================================================
//  « Enquête au manoir » — le jeu des compléments circonstanciels (CC)
//  Adresse : /cours-francais/cc  (public, sans code), puis
//            /cours-francais/cc/retrouve | trie | complete | atelier
//
//  Ce dossier est autonome : il n'utilise que React, React Router et
//  lucide-react (voir LISEZMOI.md pour le copier sur un autre site).
// =============================================================
const VOLETS = [
  {
    id: 'retrouve',
    nom: 'Retrouve',
    icone: Search,
    texte: 'Clique sur le CC dans la phrase. La réponse te donne son type.',
    couleur: 'from-amber-300 via-orange-400 to-rose-500',
    Composant: Retrouve,
    categories: true,
  },
  {
    id: 'trie',
    nom: 'Trie',
    icone: Boxes,
    texte: 'Glisse le CC dans la bonne boîte : la phrase se referme sans lui.',
    couleur: 'from-sky-300 via-indigo-400 to-violet-500',
    Composant: Trie,
    categories: true,
  },
  {
    id: 'complete',
    nom: 'Complète',
    icone: TextCursorInput,
    texte: 'Choisis le bon groupe de mots pour compléter la phrase.',
    couleur: 'from-lime-300 via-green-400 to-teal-500',
    Composant: Completer,
    categories: true,
  },
  {
    id: 'atelier',
    nom: 'Atelier',
    icone: Wrench,
    texte: 'Déplace, retire et ajoute des CC pour voir ce qui change (ou pas !).',
    couleur: 'from-pink-300 via-fuchsia-400 to-purple-500',
    Composant: Atelier,
    categories: false,
  },
]

const CLE = 'cc-categories'
function lireCats() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) || 'null')
    const ids = CATEGORIES.map((c) => c.id)
    if (Array.isArray(v) && v.length && v.every((x) => ids.includes(x))) return v
  } catch {
    /* pas de stockage : on prend les catégories par défaut */
  }
  return CATS_PAR_DEFAUT
}

// ---------- Choix des catégories (3 niveaux ou à la carte) ----------
function ChoixCategories({ cats, onChange }) {
  const memes = (a, b) => a.length === b.length && a.every((x) => b.includes(x))
  const basculer = (id) => {
    const n = cats.includes(id) ? cats.filter((x) => x !== id) : [...cats, id]
    if (n.length) onChange(CATEGORIES.map((c) => c.id).filter((x) => n.includes(x)))
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {NIVEAUX.map((n) => {
          const actif = memes(cats, n.cats)
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => onChange(n.cats)}
              className={`rounded-full px-4 py-2 text-sm sm:text-base font-bold transition-colors ${actif ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {'🔦'.repeat(n.id)} {n.nom}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => {
          const actif = cats.includes(c.id)
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => basculer(c.id)}
              aria-pressed={actif}
              className="rounded-full px-3.5 py-1.5 text-sm sm:text-base font-semibold border-2 transition-all"
              style={actif ? { background: c.couleur, borderColor: c.couleur, color: '#1e1b3a' } : { borderColor: `${c.couleur}66`, color: `${c.couleur}`, background: 'transparent', opacity: 0.7 }}
            >
              {c.emoji} {c.nom}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- Le carnet du détective : les 8 catégories, toujours avec leur émoji ----------
function Carnet() {
  return (
    <div className="cc-parchemin rounded-3xl shadow-2xl text-slate-800 px-5 sm:px-8 py-6 sm:py-8">
      <h3 className="cc-mot text-2xl sm:text-3xl font-bold text-indigo-950 flex items-center gap-3">
        <BookOpen size={28} /> Le carnet du détective
      </h3>
      <p className="mt-2 text-base sm:text-lg text-slate-600">
        Un <strong>complément circonstanciel (CC)</strong> donne le contexte de la phrase : <em>où</em>, <em>quand</em>, <em>comment</em>, <em>pourquoi</em>…
        Pour le reconnaître, <strong>fais le test</strong> : on peut le <strong>déplacer</strong> dans la phrase ✋ et le <strong>supprimer</strong> ✂️ sans que la phrase perde son sens.
      </p>
      <ul className="mt-5 grid sm:grid-cols-2 gap-3">
        {CATEGORIES.map((c) => (
          <li key={c.id} className="rounded-2xl border-2 px-4 py-3 bg-white/70" style={{ borderColor: c.couleur }}>
            <p className="font-black text-lg text-indigo-950 flex items-center gap-2">
              <span className="text-2xl" aria-hidden="true">
                {c.emoji}
              </span>
              CC de {c.nom}
              <span className="ml-auto text-sm font-bold rounded-full px-2.5 py-0.5" style={{ background: c.couleur, color: '#1e1b3a' }}>
                {c.question}
              </span>
            </p>
            <p className="mt-1 text-slate-600 text-sm sm:text-base">
              <span className="cc-mot font-semibold text-slate-800">« {c.exemple} »</span>
            </p>
            <p className="text-xs sm:text-sm text-slate-500">Indices : {c.indices}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---------- Décor : un manoir mystérieux ----------
const DECOR = [
  { s: '🔍', x: 6, y: 18, t: 4, d: 0 },
  { s: '🗝️', x: 90, y: 14, t: 3.5, d: 1 },
  { s: '🕯️', x: 94, y: 70, t: 4.5, d: 2 },
  { s: '🎩', x: 4, y: 78, t: 4, d: 1.5 },
  { s: '📜', x: 50, y: 92, t: 3.5, d: 0.5 },
]

function Cadre({ children, retour, titre, large = false }) {
  return (
    <div className="min-h-dvh text-white relative overflow-clip" style={{ background: 'linear-gradient(160deg,#1c1030 0%,#2a1038 45%,#3a1230 100%)' }}>
      <style>{STYLES}</style>
      <div className="pointer-events-none absolute -top-32 -left-24 w-[26rem] h-[26rem] rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -right-32 w-[30rem] h-[30rem] rounded-full bg-rose-600/20 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden="true">
        {DECOR.map((d, i) => (
          <span key={i} className="cc-flotte absolute opacity-20" style={{ left: `${d.x}%`, top: `${d.y}%`, fontSize: `${d.t}rem`, animationDelay: `-${d.d}s` }}>
            {d.s}
          </span>
        ))}
      </div>
      <div className={`relative mx-auto px-4 sm:px-8 pt-4 pb-14 ${large ? 'max-w-5xl tab:max-w-none tab:px-6' : 'max-w-5xl'}`}>
        <div className="flex items-center gap-3 mb-5">
          <Link to={retour} className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white/90 px-4 py-2.5 text-sm sm:text-base font-semibold transition-colors">
            <ArrowLeft size={18} /> Retour
          </Link>
          <p className="flex-1 text-center font-mono text-xs sm:text-sm tracking-[0.3em] text-amber-200/80">{titre}</p>
          <BoutonPleinEcran />
        </div>
        {children}
      </div>
    </div>
  )
}

// ---------- Menu ----------
function Menu({ cats, setCats }) {
  const [reglages, setReglages] = useState(false)
  return (
    <Cadre retour="/cours-francais" titre="LES CC · ENQUÊTE AU MANOIR">
      <header className="text-center mt-2 sm:mt-6">
        <div className="text-6xl sm:text-7xl cc-flotte" aria-hidden="true">
          🕵️
        </div>
        <h1 className="cc-mot mt-3 text-4xl sm:text-6xl font-bold leading-tight">
          Enquête au <span className="text-amber-300">manoir</span>
        </h1>
        <p className="mt-4 text-lg sm:text-2xl text-white/80 max-w-2xl mx-auto">
          Un crime dans le manoir ! Pour mener l’enquête, il faut savoir <strong className="text-amber-200">où</strong>, <strong className="text-amber-200">quand</strong>, <strong className="text-amber-200">comment</strong>,{' '}
          <strong className="text-amber-200">pourquoi</strong>… Les <strong>compléments circonstanciels</strong> te donnent les réponses.
        </p>
        <p className="mt-3 flex flex-wrap justify-center gap-2 text-2xl sm:text-3xl" aria-hidden="true">
          {CATEGORIES.map((c) => (
            <span key={c.id}>{c.emoji}</span>
          ))}
        </p>
      </header>

      <section className="mt-9 grid sm:grid-cols-2 gap-4 sm:gap-5">
        {VOLETS.map((v) => {
          const Icone = v.icone
          return (
            <Link key={v.id} to={`/cours-francais/cc/${v.id}`} className="block group">
              <div className={`rounded-3xl p-[3px] bg-gradient-to-br ${v.couleur} shadow-xl transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-[1.02]`}>
                <div className="rounded-[21px] bg-[#1f1236]/95 p-5 sm:p-6 flex items-center gap-4 h-full">
                  <div className={`shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br ${v.couleur} flex items-center justify-center shadow-lg`}>
                    <Icone size={38} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="cc-mot font-bold text-2xl sm:text-3xl">{v.nom}</p>
                    <p className="mt-1 text-sm sm:text-base text-white/65">{v.texte}</p>
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </section>

      <section className="mt-8 rounded-3xl bg-white/[0.06] border border-white/10 p-5 sm:p-6">
        <button type="button" onClick={() => setReglages((r) => !r)} className="w-full flex items-center gap-3 text-left" aria-expanded={reglages}>
          <SlidersHorizontal size={22} className="text-amber-300" />
          <span className="flex-1">
            <span className="block font-bold text-lg sm:text-xl">Quels CC jouer ?</span>
            <span className="block text-sm text-white/55">
              {cats.length} catégorie{cats.length > 1 ? 's' : ''} : {CATEGORIES.filter((c) => cats.includes(c.id)).map((c) => c.emoji).join(' ')}
            </span>
          </span>
          <span className="text-white/50 text-sm">{reglages ? 'Fermer' : 'Modifier'}</span>
        </button>
        {reglages && (
          <div className="mt-4 cc-apparait">
            <ChoixCategories cats={cats} onChange={setCats} />
          </div>
        )}
      </section>

      <section className="mt-8">
        <Carnet />
      </section>
    </Cadre>
  )
}

export default function CCView() {
  const { volet } = useParams()
  const [cats, setCats] = useState(lireCats)
  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(cats))
    } catch {
      /* tant pis : les réglages ne seront pas gardés */
    }
  }, [cats])

  if (!volet) return <Menu cats={cats} setCats={setCats} />
  const actuel = VOLETS.find((v) => v.id === volet)
  if (!actuel) return <Navigate to="/cours-francais/cc" replace />
  return <Volet actuel={actuel} cats={cats} setCats={setCats} />
}

function Volet({ actuel, cats, setCats }) {
  const [reglages, setReglages] = useState(false)
  const { Composant } = actuel
  return (
    <Cadre retour="/cours-francais/cc" titre={`LES CC · ${actuel.nom.toUpperCase()}`} large={actuel.id === 'atelier'}>
      <nav className="flex flex-wrap items-center gap-2 mb-6" aria-label="Volets du jeu">
        {VOLETS.map((v) => {
          const Icone = v.icone
          const sur = v.id === actuel.id
          return (
            <Link
              key={v.id}
              to={`/cours-francais/cc/${v.id}`}
              aria-current={sur ? 'page' : undefined}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm sm:text-base font-bold transition-colors ${sur ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white/85 hover:bg-white/20'}`}
            >
              <Icone size={18} /> {v.nom}
            </Link>
          )
        })}
        {actuel.categories && (
          <button
            type="button"
            onClick={() => setReglages((r) => !r)}
            aria-expanded={reglages}
            className="ml-auto inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2 text-sm sm:text-base transition-colors"
          >
            <SlidersHorizontal size={18} /> {CATEGORIES.filter((c) => cats.includes(c.id)).map((c) => c.emoji).join('')}
          </button>
        )}
      </nav>
      {actuel.categories && reglages && (
        <div className="mb-6 rounded-3xl bg-white/[0.06] border border-white/10 p-5 cc-apparait">
          <p className="text-sm text-white/60 mb-3">Changer les catégories relance une nouvelle enquête.</p>
          <ChoixCategories cats={cats} onChange={setCats} />
        </div>
      )}
      {/* la clef relance une manche quand on change de catégories */}
      <Composant key={cats.join('.')} cats={cats} />
    </Cadre>
  )
}
