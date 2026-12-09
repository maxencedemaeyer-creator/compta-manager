import { nomIndice } from './questionnaire.js'
import { PROFILS } from './analyse.js'
import { SEUILS } from './reglages.js'

// Petits graphiques sans bibliothèque (div + SVG), lisibles à l'écran et en projection.

export function Barres({ parts, couleur = '#3b82c4', hauteur = 16, pourcent = true }) {
  const max = Math.max(1, ...parts.map((p) => p.n))
  return (
    <div className="space-y-1">
      {parts.map((p) => (
        <div key={String(p.cle ?? p.libelle)} className="flex items-center gap-2 text-sm">
          <div className="w-44 shrink-0 text-right text-[13px] text-slate-600 leading-tight">{p.libelle}</div>
          <div className="relative flex-1 rounded bg-slate-100" style={{ height: hauteur }}>
            <div className="h-full rounded" style={{ width: `${(p.n / max) * 100}%`, background: couleur }} />
          </div>
          <div className="w-20 shrink-0 tabular-nums text-slate-700">
            {p.n}{pourcent && <span className="text-slate-400"> · {Math.round(p.pct)} %</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

// Jauge d'un indice 0-100
export function Jauge({ valeur, couleur }) {
  return (
    <div className="h-3 w-full rounded-full bg-slate-100">
      <div className="h-3 rounded-full" style={{ width: `${valeur ?? 0}%`, background: couleur }} />
    </div>
  )
}

// Nuage : préparation (→) × stress (↑), un point par élève, coloré par profil
export function NuageStressPrepa({ lignes }) {
  const L = 520, H = 360, M = 44
  const pts = lignes.filter((l) => l.ind.stress !== null && l.ind.preparation !== null)
  const x = (v) => M + (v / 100) * (L - M - 10)
  const y = (v) => H - M - (v / 100) * (H - M - 12)
  return (
    <svg viewBox={`0 0 ${L} ${H}`} className="w-full" role="img" aria-label="Nuage de points : préparation et stress">
      <rect x={x(0)} y={y(100)} width={x(100) - x(0)} height={y(0) - y(100)} fill="#fafbfc" stroke="#d6dbe3" />
      <line x1={x(SEUILS.prepaBasse)} x2={x(SEUILS.prepaBasse)} y1={y(100)} y2={y(0)} stroke="#cbd2dc" strokeDasharray="4 4" />
      <line x1={x(SEUILS.prepaHaute)} x2={x(SEUILS.prepaHaute)} y1={y(100)} y2={y(0)} stroke="#cbd2dc" strokeDasharray="4 4" />
      <line x1={x(0)} x2={x(100)} y1={y(SEUILS.stressEleve)} y2={y(SEUILS.stressEleve)} stroke="#cbd2dc" strokeDasharray="4 4" />
      <line x1={x(0)} x2={x(100)} y1={y(SEUILS.stressFaible)} y2={y(SEUILS.stressFaible)} stroke="#cbd2dc" strokeDasharray="4 4" />
      {[0, 25, 50, 75, 100].map((t) => (
        <g key={t} fontSize="11" fill="#667085">
          <text x={x(t)} y={H - M + 16} textAnchor="middle">{t}</text>
          <text x={M - 8} y={y(t) + 4} textAnchor="end">{t}</text>
        </g>
      ))}
      <text x={(L + M) / 2} y={H - 6} textAnchor="middle" fontSize="12" fill="#344054">Préparation (indice 0-100) →</text>
      <text x={12} y={H / 2} textAnchor="middle" fontSize="12" fill="#344054" transform={`rotate(-90 12 ${H / 2})`}>Stress (indice 0-100) →</text>
      {pts.map((l) => (
        <circle key={l.id} cx={x(l.ind.preparation)} cy={y(l.ind.stress)} r="6" fill={PROFILS[l.profil]?.couleur || '#8a8f98'} fillOpacity="0.8" stroke="#fff" strokeWidth="1.5">
          <title>{`${l.prenom} ${l.nom} (${l.classe}) — stress ${Math.round(l.ind.stress)}, préparation ${Math.round(l.ind.preparation)}`}</title>
        </circle>
      ))}
    </svg>
  )
}

// Couleur d'une corrélation : bleu (négative) ↔ orange (positive)
export function couleurRho(rho) {
  const a = Math.min(1, Math.abs(rho))
  const [r, g, b] = rho >= 0 ? [228, 87, 46] : [59, 130, 196]
  const mix = (c) => Math.round(255 - (255 - c) * a * 0.85)
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`
}

export function MatriceCorrelations({ blocs, matrice }) {
  return (
    <table className="text-sm border-separate border-spacing-0.5">
      <thead>
        <tr><th />{blocs.map((b) => <th key={b} className="px-0.5 pb-1 align-bottom text-[9px] font-medium leading-tight text-slate-600 w-10 max-w-[2.75rem] break-words">{nomIndice(b)}</th>)}</tr>
      </thead>
      <tbody>
        {blocs.map((a, i) => (
          <tr key={a}>
            <th className="pr-2 text-right text-xs font-medium leading-tight text-slate-600">{nomIndice(a)}</th>
            {blocs.map((b, j) => {
              const c = matrice[i][j]
              return (
                <td key={b} className="h-9 w-10 rounded text-center text-[11px] tabular-nums" style={{ background: c ? couleurRho(c.rho) : '#f3f4f6' }}
                  title={c ? `ρ = ${c.rho.toFixed(2)} · n = ${c.n}${i !== j ? ` · p = ${c.p < 0.001 ? '<0,001' : c.p.toFixed(3)}` : ''}` : 'pas assez de données'}>
                  {c ? (i === j ? '—' : c.rho.toFixed(2).replace('.', ',')) : ''}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
