import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { euroRond } from '../commun/format.js'

// =============================================================
//  Compta Maison › Analyse : fenêtre (pop-up) et petits graphiques
//  SVG sans librairie, dans l'esprit de commun/graphiques.jsx.
// =============================================================

const GRILLE = '#e2e8f0'
const TEXTE = '#64748b'
export const VERT = '#008a17'
export const ROUGE = '#dc2626'
export const COULEUR_REVENUS = '#257de0'
export const COULEUR_DEPENSES = '#f47230'

export const couleurScore = (s) => (s >= 65 ? '#16a34a' : s >= 50 ? '#f2a600' : '#dc2626')

// ---------- Fenêtre pop-up (large, défilante, Échap pour fermer) ----------
export function Fenetre({ ouvert, onFermer, titre, sousTitre, children }) {
  useEffect(() => {
    if (!ouvert) return
    const touche = (e) => e.key === 'Escape' && onFermer()
    document.addEventListener('keydown', touche)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', touche)
      document.body.style.overflow = ''
    }
  }, [ouvert, onFermer])
  if (!ouvert) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={titre}>
      <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onFermer} />
      <div className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-2xl sm:rounded-2xl">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold tracking-tight text-slate-900">{titre}</h2>
            {sousTitre && <p className="mt-0.5 text-sm text-slate-500">{sousTitre}</p>}
          </div>
          <button type="button" onClick={onFermer} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Fermer">
            <X size={20} />
          </button>
        </header>
        <div className="overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

// ---------- Jauge circulaire du score (0–100) ----------
export function Jauge({ score, taille = 112 }) {
  const r = 44
  const c = 2 * Math.PI * r
  const arc = c * 0.75 // 3/4 de cercle
  const rempli = arc * Math.max(0, Math.min(100, score)) / 100
  const couleur = couleurScore(score)
  return (
    <svg viewBox="0 0 112 112" width={taille} height={taille} role="img" aria-label={`Score ${score} sur 100`}>
      <g transform="rotate(135 56 56)">
        <circle cx="56" cy="56" r={r} fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="9" strokeDasharray={`${arc} ${c}`} strokeLinecap="round" />
        <circle cx="56" cy="56" r={r} fill="none" stroke={couleur} strokeWidth="9" strokeDasharray={`${rempli} ${c}`} strokeLinecap="round" />
      </g>
      <text x="56" y="60" textAnchor="middle" fontSize="30" fontWeight="600" fill="#fff" fontFamily="Fraunces, Georgia, serif">{score}</text>
      <text x="56" y="80" textAnchor="middle" fontSize="11" fill="rgba(255,255,255,0.6)">sur 100</text>
    </svg>
  )
}

// ---------- Anneau (donut) : répartition par catégorie ----------
// parts : [{ id, nom, couleur, valeur }]
export function Anneau({ parts, centre, sousCentre, onChoisir, taille = 150 }) {
  const [survol, setSurvol] = useState(null)
  const totalV = parts.reduce((s, p) => s + p.valeur, 0) || 1
  const R = 60
  const r = 40
  let angle = -Math.PI / 2
  const actif = parts.find((p) => p.id === survol)
  const point = (rad, a) => `${75 + rad * Math.cos(a)},${75 + rad * Math.sin(a)}`
  return (
    <svg viewBox="0 0 150 150" width={taille} height={taille} role="img" aria-label="Répartition des factures">
      {parts.map((p) => {
        const a0 = angle
        const a1 = angle + (p.valeur / totalV) * Math.PI * 2 - (parts.length > 1 ? 0.015 : 0)
        angle += (p.valeur / totalV) * Math.PI * 2
        const grand = a1 - a0 > Math.PI ? 1 : 0
        const d = parts.length === 1
          ? `M75,${75 - R} A${R},${R} 0 1 1 74.99,${75 - R} L74.99,${75 - r} A${r},${r} 0 1 0 75,${75 - r} Z`
          : `M${point(R, a0)} A${R},${R} 0 ${grand} 1 ${point(R, a1)} L${point(r, a1)} A${r},${r} 0 ${grand} 0 ${point(r, a0)} Z`
        return (
          <path
            key={p.id} d={d} fill={p.couleur} opacity={survol && survol !== p.id ? 0.35 : 1}
            stroke="#fff" strokeWidth="1" className="cursor-pointer transition-opacity"
            onMouseEnter={() => setSurvol(p.id)} onMouseLeave={() => setSurvol(null)} onClick={() => onChoisir?.(p.id)}
          />
        )
      })}
      <text x="75" y="72" textAnchor="middle" fontSize={actif ? 11 : 16} fontWeight="600" fill="#0f172a">{actif ? actif.nom.slice(0, 18) : centre}</text>
      <text x="75" y="89" textAnchor="middle" fontSize="11" fill={TEXTE}>{actif ? euroRond(actif.valeur) : sousCentre}</text>
    </svg>
  )
}

// ---------- Solde mois par mois (barres positives/négatives) ----------
// mois : [{ cle, solde, prevu, courant }]
export function BarresSolde({ mois, hauteur = 150, onChoisir, lourds = [] }) {
  const [choix, setChoix] = useState(null)
  const W = 600
  const H = hauteur
  const g = { h: 10, b: 20, l: 6, r: 6 }
  const zoneH = H - g.h - g.b - 12
  const maxP = Math.max(0, ...mois.map((m) => m.solde))
  const minN = Math.min(0, ...mois.map((m) => m.solde))
  const echelle = zoneH / (maxP - minN || 1)
  const y0 = g.h + maxP * echelle
  const larg = (W - g.l - g.r) / mois.length
  const barL = Math.min(16, larg * 0.62)
  const actif = mois.find((m) => m.cle === choix)
  const lourd = new Set(lourds.map((m) => m.cle))
  const MOIS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
  return (
    <div>
      <p className="min-h-[1.25rem] text-xs text-slate-500" aria-live="polite">
        {actif ? (
          <>
            <span className="font-semibold capitalize text-slate-800">{new Date(`${actif.cle}-01T00:00:00`).toLocaleDateString('fr-BE', { month: 'long', year: 'numeric' })}</span>
            {actif.prevu && ' (prévu)'} · revenus {euroRond(actif.rev)} · factures {euroRond(actif.dep)}{actif.vie ? ` · vie ${euroRond(actif.vie)}` : ''} ·{' '}
            <span className={actif.solde >= 0 ? 'font-semibold text-green-700' : 'font-semibold text-red-600'}>{actif.solde > 0 ? '+' : ''}{euroRond(actif.solde)}</span>
          </>
        ) : (
          <span className="text-slate-400">Survole un mois · ▲ = mois lourd à venir</span>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Solde mois par mois">
        <line x1={g.l} x2={W - g.r} y1={y0} y2={y0} stroke="#94a3b8" strokeWidth="1" />
        {mois.map((m, i) => {
          const cx = g.l + larg * i + larg / 2
          const h = Math.abs(m.solde) * echelle
          const yh = m.solde >= 0 ? y0 - h : y0
          const couleur = m.solde >= 0 ? VERT : ROUGE
          const mo = Number(m.cle.slice(5, 7))
          return (
            <g key={m.cle} opacity={choix && choix !== m.cle ? 0.45 : 1}>
              {m.courant && <rect x={g.l + larg * i} y={g.h - 6} width={larg} height={zoneH + 8} fill="#eff6ff" />}
              <rect x={cx - barL / 2} y={yh} width={barL} height={Math.max(1, h)} rx="2" fill={couleur} fillOpacity={m.prevu ? 0.35 : 0.9} stroke={m.prevu ? couleur : 'none'} strokeDasharray={m.prevu ? '3 2' : undefined} />
              {lourd.has(m.cle) && <text x={cx} y={H - 19} textAnchor="middle" fontSize="11" fill="#f47230">▲</text>}
              <text x={cx} y={H - 4} textAnchor="middle" fontSize="12" fill={m.courant ? '#1d4ed8' : TEXTE} fontWeight={m.courant || mo === 1 ? 700 : 400}>{mo === 1 ? `'${m.cle.slice(2, 4)}` : MOIS[mo - 1]}</text>
              <rect x={g.l + larg * i} y={0} width={larg} height={H} fill="transparent" className="cursor-pointer" onMouseEnter={() => setChoix(m.cle)} onMouseLeave={() => setChoix(null)} onClick={() => onChoisir?.(m.cle)} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ---------- Prospective : revenus et factures année par année (lignes) ----------
// annees : [{ annee, totalRev, totalDep, solde }]
export function LignesAnnees({ annees, hauteur = 150 }) {
  const [choix, setChoix] = useState(null)
  const W = 600
  const H = hauteur
  const g = { h: 12, b: 22, l: 44, r: 14 }
  const vals = annees.flatMap((a) => [a.totalRev, a.totalDep])
  const maxi = Math.max(1, ...vals)
  const mini = Math.min(...vals)
  const bas = Math.max(0, mini - (maxi - mini) * 0.6 - maxi * 0.05)
  const haut = maxi + (maxi - bas) * 0.08
  const zoneH = H - g.h - g.b
  const x = (i) => g.l + (i / Math.max(1, annees.length - 1)) * (W - g.l - g.r)
  const y = (v) => g.h + zoneH - ((v - bas) / (haut - bas || 1)) * zoneH
  const chemin = (cle) => annees.map((a, i) => `${i ? 'L' : 'M'}${x(i)},${y(a[cle])}`).join(' ')
  const actif = annees.find((a) => a.annee === choix)
  const ticks = [0, 1, 2].map((k) => bas + ((haut - bas) * k) / 2)
  const k = (v) => `${Math.round(v / 1000)} k`
  return (
    <div>
      <p className="min-h-[1.25rem] text-xs text-slate-500" aria-live="polite">
        {actif ? (
          <>
            <span className="font-semibold text-slate-800">{actif.annee}</span> · revenus {euroRond(actif.totalRev)} · dépenses {euroRond(actif.totalDep)} ·{' '}
            <span className={actif.solde >= 0 ? 'font-semibold text-green-700' : 'font-semibold text-red-600'}>{actif.solde > 0 ? '+' : ''}{euroRond(actif.solde)}</span>
          </>
        ) : <span className="text-slate-400">Survole une année</span>}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Prospective">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={g.l} x2={W - g.r} y1={y(v)} y2={y(v)} stroke={GRILLE} />
            <text x={g.l - 6} y={y(v) + 4} textAnchor="end" fontSize="12" fill={TEXTE}>{k(v)}</text>
          </g>
        ))}
        <path d={`${chemin('totalRev')} ${annees.map((_, i) => `L${x(annees.length - 1 - i)},${y(annees[annees.length - 1 - i].totalDep)}`).join(' ')} Z`} fill={annees[annees.length - 1]?.solde >= 0 ? VERT : ROUGE} fillOpacity="0.07" />
        <path d={chemin('totalRev')} fill="none" stroke={COULEUR_REVENUS} strokeWidth="2.5" strokeLinejoin="round" />
        <path d={chemin('totalDep')} fill="none" stroke={COULEUR_DEPENSES} strokeWidth="2.5" strokeLinejoin="round" />
        {annees.map((a, i) => (
          <g key={a.annee} className="cursor-pointer" onMouseEnter={() => setChoix(a.annee)} onMouseLeave={() => setChoix(null)}>
            <rect x={x(i) - 30} y={0} width={60} height={H} fill="transparent" />
            <circle cx={x(i)} cy={y(a.totalRev)} r={choix === a.annee ? 5 : 3.5} fill={COULEUR_REVENUS} stroke="#fff" strokeWidth="1.5" />
            <circle cx={x(i)} cy={y(a.totalDep)} r={choix === a.annee ? 5 : 3.5} fill={COULEUR_DEPENSES} stroke="#fff" strokeWidth="1.5" />
            {a.fins?.length > 0 && <text x={x(i)} y={g.h + 2} textAnchor="middle" fontSize="11" fill={VERT}>●</text>}
            <text x={x(i)} y={H - 5} textAnchor="middle" fontSize="12" fill={TEXTE} fontWeight={i === 0 ? 700 : 400}>{a.annee}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

// ---------- Barre horizontale centrée sur 0 (évolution en %), avec repère ----------
export function BarreEvolution({ valeur, repere, max = 20 }) {
  const v = Math.max(-max, Math.min(max, valeur ?? 0))
  const pos = (x) => 50 + (x / max) * 50
  const couleur = valeur === null ? '#cbd5e1' : valeur > repere ? ROUGE : valeur < 0 ? VERT : '#94a3b8'
  return (
    <div className="relative h-2 rounded-full bg-slate-100">
      <div className="absolute top-0 h-full rounded-full" style={{ left: `${Math.min(pos(0), pos(v))}%`, width: `${Math.max(1.5, Math.abs(pos(v) - pos(0)))}%`, background: couleur }} />
      <div className="absolute -top-0.5 h-3 w-px bg-slate-400" style={{ left: '50%' }} />
      <div className="absolute -top-1 h-4 w-0.5 rounded bg-slate-900" style={{ left: `${pos(repere)}%` }} title={`Repère ${repere} %`} />
    </div>
  )
}

// ---------- Barre empilée 100 % (ex. qui gagne) ----------
export function BarrePartage({ parts }) {
  return (
    <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
      {parts.map((p) => <div key={p.id} style={{ width: `${p.part}%`, background: p.couleur }} title={`${p.nom} ${Math.round(p.part)} %`} />)}
    </div>
  )
}
