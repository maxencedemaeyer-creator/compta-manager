import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, Bug, BookOpen, ListChecks, PenLine, Rocket, SlidersHorizontal, Table } from 'lucide-react'
import { FINS, GROUPE, GROUPES, GROUPES_PAR_DEFAUT, NIVEAUX, PRONOMS, VERBES } from './verbes.js'
import { decoupe } from './logique.js'
import { BoutonPleinEcran, Legende, Mot, STYLES } from './ui.jsx'
import Ecris from './Ecris.jsx'
import Choisis from './Choisis.jsx'
import Conjugue from './Conjugue.jsx'
import Erreur from './Erreur.jsx'

// =============================================================
//  « Mission Présent » — conjugaison à l'indicatif présent
//  Adresse : /cours-francais/conjugaison  (public, sans code), puis
//            /cours-francais/conjugaison/ecris | choisis | conjugue | erreur
//
//  Ce dossier est autonome : il n'utilise que React, React Router et
//  lucide-react (voir LISEZMOI.md pour le copier sur un autre site).
// =============================================================
const BASE = '/cours-francais/conjugaison'

const VOLETS = [
  { id: 'ecris', nom: 'Écris', icone: PenLine, texte: 'Complète la phrase : écris toi-même le verbe conjugué.', couleur: 'from-amber-300 via-orange-400 to-rose-500', Composant: Ecris },
  { id: 'choisis', nom: 'Choisis', icone: ListChecks, texte: 'Trouve le sujet et choisis la bonne forme du verbe.', couleur: 'from-sky-300 via-cyan-400 to-teal-500', Composant: Choisis },
  { id: 'conjugue', nom: 'Conjugue', icone: Table, texte: 'Complète le tableau : range chaque forme avec son pronom.', couleur: 'from-lime-300 via-green-400 to-emerald-500', Composant: Conjugue },
  { id: 'erreur', nom: 'Chasse l’erreur', icone: Bug, texte: 'Une phrase est mal conjuguée : trouve-la et corrige !', couleur: 'from-pink-300 via-fuchsia-400 to-purple-500', Composant: Erreur },
]

// Ce que le jeu travaille (attendus P5-P6, domaine Écrire 4.6.2 « Conjuguer à l'écrit »)
const ATTENDUS = [
  'Conjuguer à toutes les personnes au présent de l’indicatif. Distinguer le radical de la terminaison.',
  'Accorder le verbe avec le sujet.',
  'Connaître la conjugaison des verbes en -ER avec variation du radical (appeler, acheter, nettoyer…).',
  'Connaître la conjugaison des verbes en -IR, en -(D)RE et des principaux verbes irréguliers (prendre, mettre, venir, faire, dire, pouvoir, vouloir…).',
  'Connaître les notions de personne, de radical, de terminaison.',
]

const CLE = 'conjugaison-groupes'
function lireGroupes() {
  try {
    const v = JSON.parse(localStorage.getItem(CLE) || 'null')
    const ids = GROUPES.map((g) => g.id)
    if (Array.isArray(v) && v.length && v.every((x) => ids.includes(x))) return v
  } catch {
    /* pas de stockage : groupes par défaut */
  }
  return GROUPES_PAR_DEFAUT
}

// ---------- Choix des verbes (3 niveaux ou à la carte) ----------
function ChoixGroupes({ groupes, onChange }) {
  const memes = (a, b) => a.length === b.length && a.every((x) => b.includes(x))
  const basculer = (id) => {
    const n = groupes.includes(id) ? groupes.filter((x) => x !== id) : [...groupes, id]
    if (n.length) onChange(GROUPES.map((g) => g.id).filter((x) => n.includes(x)))
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {NIVEAUX.map((n) => (
          <button key={n.id} type="button" onClick={() => onChange(n.groupes)} className={`rounded-full px-4 py-2 text-sm sm:text-base font-bold transition-colors ${memes(groupes, n.groupes) ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white hover:bg-white/20'}`}>
            {'🚀'.repeat(n.id)} {n.nom}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {GROUPES.map((g) => {
          const actif = groupes.includes(g.id)
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => basculer(g.id)}
              aria-pressed={actif}
              className="rounded-full px-3.5 py-1.5 text-sm sm:text-base font-semibold border-2 transition-all"
              style={actif ? { background: g.couleur, borderColor: g.couleur, color: '#1e1b3a' } : { borderColor: `${g.couleur}66`, color: g.couleur, opacity: 0.75 }}
            >
              Verbes {g.nom} <span className="opacity-70">({g.exemple})</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- La fiche mémo : terminaisons et irréguliers ----------
function FicheMemo() {
  const modeles = ['er', 'ir', 'dre'].map((g) => ({ groupe: g, verbe: VERBES.find((v) => v.inf === GROUPE[g].exemple) }))
  const irreguliers = VERBES.filter((v) => v.groupe === 'irr')
  return (
    <div className="cj-papier rounded-3xl shadow-2xl text-slate-800 px-5 sm:px-8 py-6 sm:py-8">
      <h3 className="cj-mot text-2xl sm:text-3xl font-bold text-indigo-950 flex items-center gap-3">
        <BookOpen size={28} /> La fiche mémo du présent
      </h3>
      <p className="mt-2 text-base sm:text-lg text-slate-600">
        Le <strong>présent de l’indicatif</strong> dit ce qui se passe <em>maintenant</em>, ce qui est vrai en général ou une habitude. Un verbe se coupe en deux : le <strong className="text-sky-700">radical</strong> et la{' '}
        <strong className="text-amber-700 underline decoration-amber-400 decoration-2">terminaison</strong>.
      </p>
      <div className="mt-5 grid md:grid-cols-3 gap-3">
        {modeles.map(({ groupe, verbe }) => (
          <div key={groupe} className="rounded-2xl border-2 bg-white/70 px-4 py-3" style={{ borderColor: GROUPE[groupe].couleur }}>
            <p className="font-black text-indigo-950">
              Verbes {GROUPE[groupe].nom} <span className="font-medium text-slate-500">· {verbe.inf}</span>
            </p>
            <ul className="mt-2 text-lg sm:text-xl leading-relaxed">
              {PRONOMS.map((p, i) => {
                const d = decoupe(verbe, i)
                return (
                  <li key={i}>
                    <span className="text-slate-500 inline-block w-24">{p}</span>
                    <Mot radical={d.radical} terminaison={d.terminaison} sombre={false} />
                  </li>
                )
              })}
            </ul>
            <p className="mt-1 text-sm text-slate-500">
              Terminaisons : {FINS[groupe].map((f) => `-${f || '(rien)'}`).join(' · ')}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-5 font-bold text-indigo-950">Les irréguliers à connaître :</p>
      <p className="mt-2 flex flex-wrap gap-2">
        {irreguliers.map((v) => (
          <span key={v.inf} className="cj-mot rounded-full px-3.5 py-1 text-lg font-semibold border-2 bg-white/70" style={{ borderColor: GROUPE.irr.couleur }}>
            {v.inf}
          </span>
        ))}
      </p>
      <div className="mt-5 rounded-2xl bg-indigo-50 border-2 border-indigo-200 px-4 py-3">
        <p className="font-bold text-indigo-950">Ce que le jeu travaille (programme P5-P6)</p>
        <ul className="mt-1 list-disc pl-5 text-sm sm:text-base text-slate-700 space-y-0.5">
          {ATTENDUS.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

const ETOILES = Array.from({ length: 22 }, (_, i) => ({ x: (i * 37) % 100, t: 0.6 + ((i * 7) % 10) / 12, d: 14 + ((i * 5) % 16), r: (i * 3) % 20, c: ['#fde68a', '#a5f3fc', '#fbcfe8', '#ddd6fe'][i % 4] }))

function Cadre({ children, retour, titre }) {
  return (
    <div className="min-h-dvh text-white relative overflow-hidden" style={{ background: 'linear-gradient(170deg,#0b1030 0%,#1a1250 50%,#2b1458 100%)' }}>
      <style>{STYLES}</style>
      <div className="pointer-events-none absolute -top-32 -right-24 w-[26rem] h-[26rem] rounded-full bg-violet-500/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 -left-32 w-[30rem] h-[30rem] rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {ETOILES.map((e, i) => (
          <span key={i} className="cj-etoile rounded-full" style={{ left: `${e.x}%`, top: '100%', width: `${e.t * 4}px`, height: `${e.t * 4}px`, background: e.c, animationDuration: `${e.d}s`, animationDelay: `-${e.r}s` }} />
        ))}
      </div>
      <div className="relative max-w-5xl mx-auto px-4 sm:px-8 pt-3 pb-6">
        <div className="flex items-center gap-3 mb-3">
          <Link to={retour} className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 text-white/90 px-4 py-2.5 text-sm sm:text-base font-semibold transition-colors">
            <ArrowLeft size={18} /> Retour
          </Link>
          <p className="flex-1 text-center font-mono text-xs sm:text-sm tracking-[0.3em] text-cyan-200/80">{titre}</p>
          <BoutonPleinEcran />
        </div>
        {children}
      </div>
    </div>
  )
}

function Menu({ groupes, setGroupes }) {
  const [reglages, setReglages] = useState(false)
  return (
    <Cadre retour="/cours-francais" titre="MISSION PRÉSENT · CONJUGAISON">
      <header className="text-center mt-2 sm:mt-6">
        <div className="text-6xl sm:text-7xl cj-flotte" aria-hidden="true">
          🚀
        </div>
        <h1 className="cj-mot mt-3 text-4xl sm:text-6xl font-bold leading-tight">
          Mission <span className="text-cyan-300">Présent</span>
        </h1>
        <p className="mt-4 text-lg sm:text-2xl text-white/80 max-w-2xl mx-auto">
          Pour décoller, il faut bien conjuguer ! Aujourd’hui : le <strong className="text-amber-200">présent de l’indicatif</strong>.
        </p>
        <div className="mt-4 flex justify-center">
          <Legende />
        </div>
      </header>

      <section className="mt-9 grid sm:grid-cols-2 gap-4 sm:gap-5">
        {VOLETS.map((v) => {
          const Icone = v.icone
          return (
            <Link key={v.id} to={`${BASE}/${v.id}`} className="block group">
              <div className={`rounded-3xl p-[3px] bg-gradient-to-br ${v.couleur} shadow-xl transition-transform duration-200 group-hover:-translate-y-1.5 group-hover:scale-[1.02]`}>
                <div className="rounded-[21px] bg-[#130f3d]/95 p-5 sm:p-6 flex items-center gap-4 h-full">
                  <div className={`shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br ${v.couleur} flex items-center justify-center shadow-lg`}>
                    <Icone size={38} className="text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="cj-mot font-bold text-2xl sm:text-3xl">{v.nom}</p>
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
          <SlidersHorizontal size={22} className="text-cyan-300" />
          <span className="flex-1">
            <span className="block font-bold text-lg sm:text-xl">Quels verbes jouer ?</span>
            <span className="block text-sm text-white/55">Verbes {GROUPES.filter((g) => groupes.includes(g.id)).map((g) => g.nom).join(', ')}</span>
          </span>
          <span className="text-white/50 text-sm">{reglages ? 'Fermer' : 'Modifier'}</span>
        </button>
        {reglages && (
          <div className="mt-4 cj-apparait">
            <ChoixGroupes groupes={groupes} onChange={setGroupes} />
          </div>
        )}
      </section>

      <section className="mt-8">
        <FicheMemo />
      </section>
    </Cadre>
  )
}

function Volet({ actuel, groupes, setGroupes }) {
  const [reglages, setReglages] = useState(false)
  const { Composant } = actuel
  return (
    <Cadre retour={BASE} titre={`MISSION PRÉSENT · ${actuel.nom.toUpperCase()}`}>
      <nav className="flex flex-wrap items-center gap-2 mb-3" aria-label="Volets du jeu">
        {VOLETS.map((v) => {
          const Icone = v.icone
          const sur = v.id === actuel.id
          return (
            <Link key={v.id} to={`${BASE}/${v.id}`} aria-current={sur ? 'page' : undefined} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm sm:text-base font-bold transition-colors ${sur ? 'bg-amber-300 text-slate-900' : 'bg-white/10 text-white/85 hover:bg-white/20'}`}>
              <Icone size={18} /> {v.nom}
            </Link>
          )
        })}
        <button type="button" onClick={() => setReglages((r) => !r)} aria-expanded={reglages} className="ml-auto inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2 text-sm sm:text-base transition-colors">
          <SlidersHorizontal size={18} /> {GROUPES.filter((g) => groupes.includes(g.id)).map((g) => `-${g.id === 'irr' ? 'irr.' : g.id.toUpperCase()}`).join(' ')}
        </button>
      </nav>
      {reglages && (
        <div className="mb-6 rounded-3xl bg-white/[0.06] border border-white/10 p-5 cj-apparait">
          <p className="text-sm text-white/60 mb-3">Changer les verbes relance une nouvelle mission.</p>
          <ChoixGroupes groupes={groupes} onChange={setGroupes} />
        </div>
      )}
      {/* la clef relance une manche quand on change de groupes */}
      <Composant key={groupes.join('.')} groupes={groupes} />
    </Cadre>
  )
}

export default function ConjugaisonView() {
  const { volet } = useParams()
  const [groupes, setGroupes] = useState(lireGroupes)
  useEffect(() => {
    try {
      localStorage.setItem(CLE, JSON.stringify(groupes))
    } catch {
      /* tant pis : les réglages ne seront pas gardés */
    }
  }, [groupes])

  if (!volet) return <Menu groupes={groupes} setGroupes={setGroupes} />
  if (volet === 'decoupe') return <Navigate to={`${BASE}/ecris`} replace /> // ancien volet
  const actuel = VOLETS.find((v) => v.id === volet)
  if (!actuel) return <Navigate to={BASE} replace />
  return <Volet actuel={actuel} groupes={groupes} setGroupes={setGroupes} />
}
