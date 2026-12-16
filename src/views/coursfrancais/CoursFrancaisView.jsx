import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpenText, Hourglass, Lock, Maximize, Minimize, PencilLine, Rocket, Search, Sparkles } from 'lucide-react'

// =============================================================
//  Application « Français » : le dossier des petits jeux pour les
//  cours de français (à projeter en classe). Public : pas de code,
//  on l'ouvre directement avec l'adresse /cours-francais.
//
//  Pour ajouter un jeu : ajouter un objet dans JEUX ci-dessous
//  (to = adresse du jeu, ex. '/cours-francais/dictee'), puis sa
//  route dans src/App.jsx.
//
//  Cette page d'accueil est autonome (aucune donnée, aucun code PIN) :
//  seulement React, React Router et lucide-react. Les jeux qu'elle
//  range ont leurs propres fichiers (ex. Savoir écrire : code: true =
//  le jeu demande le code PIN de Maxence).
// =============================================================
const JEUX = [
  {
    id: 'cc',
    titre: 'LES CC',
    texte: 'Enquête au manoir : les compléments circonstanciels',
    couleur: 'from-amber-300 via-orange-400 to-rose-500',
    icon: Search,
    to: '/cours-francais/cc',
  },
  {
    id: 'conjugaison',
    titre: 'LE PRÉSENT',
    texte: 'Mission conjugaison : l’indicatif présent',
    couleur: 'from-cyan-300 via-sky-400 to-indigo-500',
    icon: Rocket,
    to: '/cours-francais/conjugaison',
  },
  {
    id: 'temps',
    titre: 'TEMPS SIMPLE ET TEMPS COMPOSÉ',
    texte: 'Auxiliaires être et avoir, participe passé, nom des temps',
    couleur: 'from-pink-300 via-fuchsia-400 to-lime-400',
    icon: Hourglass,
    to: '/cours-francais/temps',
  },
  {
    id: 'savoir-ecrire',
    titre: 'SAVOIR ÉCRIRE',
    texte: 'Idées de productions d’écrit (P5-P6)',
    couleur: 'from-sky-400 via-indigo-500 to-violet-600',
    icon: PencilLine,
    to: '/cours-francais/savoir-ecrire',
    code: true,
  },
  // {
  //   id: 'exemple',
  //   titre: 'EXEMPLE',
  //   texte: 'Description courte du jeu',
  //   couleur: 'from-amber-300 via-orange-400 to-rose-500',
  //   icon: PencilLine,
  //   to: '/cours-francais/exemple',
  // },
]

// Lettres du titre : une couleur chacune
const TITRE = [
  { l: 'F', c: '#fbbf24' },
  { l: 'r', c: '#fb7185' },
  { l: 'a', c: '#38bdf8' },
  { l: 'n', c: '#a3e635' },
  { l: 'ç', c: '#f472b6' },
  { l: 'a', c: '#fbbf24' },
  { l: 'i', c: '#c084fc' },
  { l: 's', c: '#2dd4bf' },
]

// Signes qui flottent en arrière-plan (position en %, taille en rem, durée en s)
const FLOTTANTS = [
  { s: 'é', x: 6, y: 78, t: 4.5, d: 16, r: 0, c: '#fbbf24' },
  { s: '«»', x: 18, y: 30, t: 3, d: 21, r: 3, c: '#38bdf8' },
  { s: 'ç', x: 30, y: 88, t: 5.5, d: 18, r: 6, c: '#f472b6' },
  { s: '?', x: 44, y: 18, t: 4, d: 23, r: 1, c: '#a3e635' },
  { s: 'à', x: 56, y: 82, t: 3.5, d: 17, r: 8, c: '#c084fc' },
  { s: '!', x: 68, y: 26, t: 5, d: 20, r: 4, c: '#fb7185' },
  { s: 'œ', x: 80, y: 74, t: 4.5, d: 19, r: 2, c: '#2dd4bf' },
  { s: 'ê', x: 90, y: 22, t: 3.5, d: 24, r: 7, c: '#fbbf24' },
  { s: '…', x: 12, y: 54, t: 4, d: 22, r: 5, c: '#a3e635' },
  { s: 'è', x: 36, y: 58, t: 3, d: 25, r: 9, c: '#fb7185' },
  { s: '—', x: 74, y: 52, t: 4, d: 18, r: 10, c: '#38bdf8' },
  { s: 'ù', x: 94, y: 56, t: 5, d: 21, r: 11, c: '#c084fc' },
  { s: ';', x: 50, y: 44, t: 3.5, d: 26, r: 12, c: '#f472b6' },
  { s: 'î', x: 24, y: 8, t: 4, d: 19, r: 13, c: '#2dd4bf' },
]

const MOTS = ['lire', 'écrire', 'conjuguer', 'accorder', 'dicter', 'inventer', 'jouer']

const STYLES = `
@keyframes cf-monte { 0% { transform: translateY(0) rotate(-8deg); opacity: 0; } 12% { opacity: .5; } 88% { opacity: .5; } 100% { transform: translateY(-110vh) rotate(14deg); opacity: 0; } }
@keyframes cf-saute { 0% { transform: translateY(-60px) scale(.6); opacity: 0; } 55% { transform: translateY(8px) scale(1.08); opacity: 1; } 75% { transform: translateY(-4px) scale(.98); } 100% { transform: translateY(0) scale(1); opacity: 1; } }
@keyframes cf-flotte { 0%,100% { transform: translateY(0) rotate(-5deg); } 50% { transform: translateY(-9px) rotate(5deg); } }
@keyframes cf-mot { 0% { opacity: 0; transform: translateY(14px); } 12%,88% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(-14px); } }
@keyframes cf-pulse { 0%,100% { opacity: .45; } 50% { opacity: .9; } }
@keyframes cf-crayon { 0%,100% { transform: rotate(-12deg) translate(0,0); } 50% { transform: rotate(-4deg) translate(4px,-3px); } }
.cf-seyes {
  background-image:
    repeating-linear-gradient(to bottom, rgba(147,197,253,.07) 0 1px, transparent 1px 32px),
    repeating-linear-gradient(to right, rgba(147,197,253,.05) 0 1px, transparent 1px 32px);
}
.cf-flottant { position: absolute; font-family: Fraunces, Georgia, serif; font-weight: 600; animation: cf-monte linear infinite; will-change: transform; }
.cf-lettre { display: inline-block; font-family: Fraunces, Georgia, serif; font-weight: 600; animation: cf-saute .8s cubic-bezier(.3,1.3,.5,1) backwards; transition: transform .2s; cursor: default; }
.cf-lettre:hover { transform: translateY(-10px) rotate(-6deg) scale(1.12); }
.cf-logo { animation: cf-flotte 4s ease-in-out infinite; }
.cf-mot { animation: cf-mot 2.4s ease-in-out both; display: inline-block; min-width: 5.2em; text-align: center; }
.cf-pulse { animation: cf-pulse 2.4s ease-in-out infinite; }
.cf-crayon { animation: cf-crayon 2.6s ease-in-out infinite; transform-origin: bottom left; }
.cf-papier {
  background-color: #fffaf0;
  background-image:
    linear-gradient(to right, transparent 54px, rgba(244,63,94,.45) 54px 56px, transparent 56px),
    repeating-linear-gradient(to bottom, transparent 0 31px, rgba(59,130,246,.28) 31px 32px);
}
@media (prefers-reduced-motion: reduce) {
  .cf-flottant, .cf-lettre, .cf-logo, .cf-mot, .cf-pulse, .cf-crayon { animation: none; }
  .cf-flottant { opacity: .25; }
}
`

// Mot qui change toutes les 2,4 secondes sous le titre
function MotQuiTourne() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % MOTS.length), 2400)
    return () => clearInterval(id)
  }, [])
  return (
    <span key={i} className="cf-mot text-amber-300">
      {MOTS[i]}
    </span>
  )
}

// Bouton plein écran (pratique pour projeter)
function BoutonPleinEcran() {
  const [plein, setPlein] = useState(false)
  useEffect(() => {
    const maj = () => setPlein(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', maj)
    return () => document.removeEventListener('fullscreenchange', maj)
  }, [])
  if (!document.documentElement.requestFullscreen) return null
  const Icone = plein ? Minimize : Maximize
  return (
    <button
      type="button"
      onClick={() => (plein ? document.exitFullscreen() : document.documentElement.requestFullscreen())}
      className="absolute top-4 right-4 sm:top-6 sm:right-6 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white flex items-center justify-center backdrop-blur transition-colors"
      aria-label={plein ? 'Quitter le plein écran' : 'Plein écran'}
    >
      <Icone size={20} />
    </button>
  )
}

function CarteJeu({ jeu }) {
  const Icone = jeu.icon || PencilLine
  return (
    <Link to={jeu.to} className="block group">
      <div className={`rounded-3xl p-[3px] bg-gradient-to-br ${jeu.couleur} shadow-xl transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:rotate-[-1deg] group-hover:scale-[1.03]`}>
        <div className="relative rounded-[21px] bg-[#17124a]/95 p-5 flex flex-col items-center text-center h-full">
          <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${jeu.couleur} flex items-center justify-center shadow-lg`}>
            <Icone size={40} className="text-white" />
          </div>
          {jeu.code && <Lock size={14} className="absolute top-3 right-3 text-white/40" aria-label="Accès avec code" />}
          <p className="mt-4 font-black text-xl tracking-tight text-white">{jeu.titre}</p>
          {jeu.texte && <p className="mt-1 text-sm text-white/60">{jeu.texte}</p>}
        </div>
      </div>
    </Link>
  )
}

// Emplacement pas encore occupé
function SlotBientot({ couleur }) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-white/15 bg-white/[0.03] p-5 flex flex-col items-center justify-center text-center aspect-[4/3] cf-pulse">
      <div className="w-14 h-14 rounded-2xl border-2 border-dashed flex items-center justify-center" style={{ borderColor: couleur, color: couleur }}>
        <Lock size={22} />
      </div>
      <p className="mt-3 font-mono text-xs tracking-[0.3em] text-white/40">BIENTÔT</p>
    </div>
  )
}

export default function CoursFrancaisView() {
  const vide = JEUX.length === 0

  return (
    <div className="min-h-dvh bg-[#14103a] text-white relative overflow-hidden">
      <style>{STYLES}</style>

      {/* Décor : cahier Seyès, halos de couleur, signes qui montent */}
      <div className="pointer-events-none absolute inset-0 cf-seyes" />
      <div className="pointer-events-none absolute -top-40 -left-32 w-[28rem] h-[28rem] rounded-full bg-fuchsia-600/25 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-40 w-[30rem] h-[30rem] rounded-full bg-sky-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 left-1/4 w-[30rem] h-[30rem] rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {FLOTTANTS.map((f, i) => (
          <span
            key={i}
            className="cf-flottant"
            style={{ left: `${f.x}%`, top: `${f.y}%`, fontSize: `${f.t}rem`, color: f.c, animationDuration: `${f.d}s`, animationDelay: `-${f.r * 2}s` }}
          >
            {f.s}
          </span>
        ))}
      </div>

      <BoutonPleinEcran />

      <div className="relative max-w-4xl mx-auto px-5 sm:px-8 pt-14 sm:pt-16 pb-12">
        {/* En-tête */}
        <header className="flex flex-col items-center text-center">
          <div className="cf-logo w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-br from-amber-400 via-rose-500 to-violet-600 flex items-center justify-center shadow-2xl shadow-rose-500/40">
            <BookOpenText size={46} className="text-white" />
          </div>
          <p className="mt-6 font-mono text-[11px] sm:text-xs tracking-[0.4em] text-sky-300/80">COURS DE</p>
          <h1 className="text-6xl sm:text-8xl leading-none tracking-tight" aria-label="Français">
            {TITRE.map((t, i) => (
              <span key={i} className="cf-lettre" style={{ color: t.c, animationDelay: `${i * 0.07}s`, textShadow: `0 0 28px ${t.c}66` }} aria-hidden="true">
                {t.l}
              </span>
            ))}
          </h1>
          <p className="mt-5 text-lg sm:text-2xl text-white/80">
            On va <MotQuiTourne /> en s’amusant !
          </p>
        </header>

        {/* Les jeux */}
        <section className="mt-12 sm:mt-14">
          <div className="flex items-center justify-center gap-2 mb-5">
            <Sparkles size={16} className="text-amber-300" />
            <h2 className="font-mono text-sm tracking-[0.3em] text-white/70">{vide ? 'LES JEUX' : 'CHOISIS UN JEU'}</h2>
            <Sparkles size={16} className="text-amber-300" />
          </div>

          {vide ? (
            <div className="relative max-w-xl mx-auto">
              {/* Feuille de cahier */}
              <div className="cf-papier rounded-3xl rotate-[-1.2deg] shadow-2xl shadow-black/40 px-6 sm:px-8 pt-8 pb-10 pl-[4.5rem] sm:pl-[4.75rem] text-slate-800">
                <p className="text-sm font-mono tracking-widest text-rose-500/80">DANS LE CAHIER…</p>
                <p className="mt-2 font-serif text-3xl sm:text-4xl font-semibold leading-[32px] text-indigo-900" style={{ fontFamily: 'Fraunces, Georgia, serif' }}>
                  Les jeux arrivent bientôt&nbsp;!
                </p>
                <p className="mt-6 leading-[32px] text-slate-600">Orthographe, conjugaison, vocabulaire…<br />Rendez-vous très vite en classe.</p>
              </div>
              <PencilLine size={64} className="cf-crayon absolute -bottom-5 -right-2 sm:-right-6 text-amber-400 drop-shadow-lg" strokeWidth={1.6} />
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
              {JEUX.map((jeu) => (
                <CarteJeu key={jeu.id} jeu={jeu} />
              ))}
            </div>
          )}

          {vide && (
            <div className="mt-14 grid grid-cols-3 gap-3 sm:gap-6 max-w-2xl mx-auto">
              <SlotBientot couleur="#fbbf24" />
              <SlotBientot couleur="#38bdf8" />
              <SlotBientot couleur="#f472b6" />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
