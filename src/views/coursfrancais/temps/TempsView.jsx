import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, BookOpen, Clock, Hourglass, Link2, PenLine, Shapes } from 'lucide-react'
import { BoutonPleinEcran, C_AUX, C_PP, C_SIMPLE, STYLES } from './ui.jsx'
import { Auxiliaire, Memo, Participe, QuelTemps, Tri } from './Volets.jsx'

// =============================================================
//  « Temps simple et temps composé » (P6, conjugaison)
//  Adresse : /cours-francais/temps  (public, sans code), puis
//            /cours-francais/temps/tri | auxiliaire | participe | quel-temps | memo
//
//  Ce dossier est autonome : il n'utilise que React, React Router et
//  lucide-react (voir LISEZMOI.md pour le copier sur un autre site).
// =============================================================
const BASE = '/cours-francais/temps'

const VOLETS = [
  { id: 'tri', num: 1, nom: 'Simple ou composé ?', court: 'Simple ou composé', icone: Shapes, texte: '1 mot ou 2 mots ? Repère les temps composés… et les pièges !', couleur: 'from-cyan-300 via-sky-400 to-indigo-500', Composant: Tri },
  { id: 'auxiliaire', num: 2, nom: 'L’auxiliaire', court: 'Auxiliaire', icone: Link2, texte: 'Avoir ou être, à quel temps ? Choisis le bon auxiliaire.', couleur: 'from-pink-300 via-rose-400 to-fuchsia-500', Composant: Auxiliaire },
  { id: 'participe', num: 3, nom: 'Le participe passé', court: 'Participe passé', icone: PenLine, texte: 'Complète le temps composé avec le bon participe passé.', couleur: 'from-lime-300 via-green-400 to-emerald-500', Composant: Participe },
  { id: 'quel-temps', num: 4, nom: 'Quel est ce temps ?', court: 'Quel temps ?', icone: Clock, texte: 'Trouve le nom exact du temps de conjugaison.', couleur: 'from-amber-300 via-orange-400 to-rose-500', Composant: QuelTemps },
]
const MEMO = { id: 'memo', nom: 'Mémo', court: 'Mémo', icone: BookOpen, Composant: Memo }

const FLOTTANTS = Array.from({ length: 14 }, (_, i) => ({ s: ['⏳', '⌛', '🕰️', '⏰'][i % 4], x: (i * 41) % 100, t: 1.2 + ((i * 7) % 10) / 8, d: 18 + ((i * 5) % 14), r: (i * 3) % 20 }))

function Cadre({ children, retour, titre }) {
  return (
    <div className="min-h-dvh text-white relative overflow-clip" style={{ background: 'linear-gradient(165deg,#071a2f 0%,#132048 45%,#2a1448 100%)' }}>
      <style>{STYLES}</style>
      <div className="pointer-events-none absolute -top-32 -right-24 w-[26rem] h-[26rem] rounded-full bg-pink-500/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -left-32 w-[30rem] h-[30rem] rounded-full bg-lime-400/10 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 overflow-clip" aria-hidden="true">
        {FLOTTANTS.map((e, i) => (
          <span key={i} className="tp-flottant" style={{ left: `${e.x}%`, top: '100%', fontSize: `${e.t}rem`, animationDuration: `${e.d}s`, animationDelay: `-${e.r}s` }}>
            {e.s}
          </span>
        ))}
      </div>
      <div className="relative max-w-5xl mx-auto px-4 sm:px-8 pt-3 pb-8">
        <div className="flex items-center gap-3 mb-3">
          <Link to={retour} className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white/90 px-4 py-2.5 text-sm sm:text-base font-semibold transition-colors">
            <ArrowLeft size={18} /> Retour
          </Link>
          <p className="flex-1 text-center font-mono text-xs sm:text-sm tracking-[0.25em] text-pink-200/80">{titre}</p>
          <BoutonPleinEcran />
        </div>
        {children}
      </div>
    </div>
  )
}

function Menu() {
  return (
    <Cadre retour="/cours-francais" titre="CONJUGAISON">
      <header className="text-center mt-2 sm:mt-5">
        <div className="text-6xl sm:text-7xl tp-balance" aria-hidden="true">
          ⏳
        </div>
        <h1 className="tp-mot mt-3 text-4xl sm:text-6xl font-bold leading-tight">
          Temps <span style={{ color: C_SIMPLE }}>simple</span> et temps <span style={{ color: C_AUX }}>composé</span>
        </h1>
        <p className="mt-4 text-lg sm:text-2xl text-white/80 max-w-3xl mx-auto">
          Un temps simple s’écrit en <strong style={{ color: C_SIMPLE }}>1 mot</strong>. Un temps composé en <strong style={{ color: C_AUX }}>2 mots</strong> : l’<strong style={{ color: C_AUX }}>auxiliaire</strong> (avoir ou être) + le{' '}
          <strong style={{ color: C_PP }}>participe passé</strong>.
        </p>
      </header>

      <p className="mt-8 text-center font-mono text-xs sm:text-sm tracking-[0.3em] text-white/60">FAIS LES JEUX DANS L’ORDRE : 1 → 4</p>
      <section className="mt-3 grid sm:grid-cols-2 gap-4 sm:gap-5">
        {VOLETS.map((v) => {
          const Icone = v.icone
          return (
            <Link key={v.id} to={`${BASE}/${v.id}`} className="block group">
              <div className={`rounded-3xl p-[3px] bg-gradient-to-br ${v.couleur} shadow-xl transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-[1.02]`}>
                <div className="rounded-[21px] bg-[#111a3d]/95 p-5 sm:p-6 flex items-center gap-4 h-full">
                  <div className={`relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br ${v.couleur} flex items-center justify-center shadow-lg`}>
                    <Icone size={36} className="text-white" />
                    <span className="absolute -top-2 -left-2 w-8 h-8 rounded-full bg-white text-slate-900 font-black flex items-center justify-center shadow">{v.num}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="tp-mot font-bold text-2xl sm:text-3xl">{v.nom}</p>
                    <p className="mt-1 text-sm sm:text-base text-white/65">{v.texte}</p>
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm sm:text-base text-white/70">
        <Hourglass size={18} className="text-amber-300" />
        <span>Une partie = 8 à 10 phrases, tirées au hasard. Une étoile ⭐ quand c’est juste du premier coup.</span>
      </div>

      <section className="mt-8">
        <Memo />
      </section>
    </Cadre>
  )
}

function Volet({ actuel }) {
  const { Composant } = actuel
  return (
    <Cadre retour={BASE} titre={`TEMPS SIMPLE ET COMPOSÉ${actuel.num ? ` · JEU ${actuel.num}` : ''}`}>
      <nav className="flex flex-wrap items-center gap-2 mb-4" aria-label="Jeux">
        {[...VOLETS, MEMO].map((v) => {
          const Icone = v.icone
          const sur = v.id === actuel.id
          return (
            <Link key={v.id} to={`${BASE}/${v.id}`} aria-current={sur ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm sm:text-base font-bold transition-colors ${sur ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white/85 hover:bg-white/20'} ${v.id === 'memo' ? 'sm:ml-auto' : ''}`}>
              {v.num ? <span className="font-black">{v.num}.</span> : <Icone size={18} />} {v.court}
            </Link>
          )
        })}
      </nav>
      <Composant key={actuel.id} />
    </Cadre>
  )
}

export default function TempsView() {
  const { volet } = useParams()
  if (!volet) return <Menu />
  const actuel = [...VOLETS, MEMO].find((v) => v.id === volet)
  if (!actuel) return <Navigate to={BASE} replace />
  return <Volet actuel={actuel} />
}
