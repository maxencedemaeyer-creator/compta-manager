import { useState } from 'react'
import { euro, euroRond } from './format.js'

// =============================================================
//  Graphiques de Compta Maison (SVG/CSS, aucune librairie).
//  Au toucher ou au survol d'une barre/d'un point, le détail
//  s'affiche dans la ligne juste au-dessus du graphique.
// =============================================================

const GRILLE = '#e2e8f0'
const TEXTE = '#64748b'
const FOND = '#ffffff'
const COULEUR_PRIX = '#257de0'

// Graduation « ronde » : 0 … max
function echelle(max, nb = 4) {
  if (max <= 0) return { max: 1, pas: 0.25 }
  const brut = max / nb
  const p = Math.pow(10, Math.floor(Math.log10(brut)))
  const n = brut / p
  const pas = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
  return { max: pas * Math.ceil(max / pas), pas }
}

const compact = (x) => (x >= 1000 ? `${(x / 1000).toLocaleString('fr-BE', { maximumFractionDigits: 1 })} k` : String(Math.round(x * 10) / 10))

// ---------- Barres verticales, éventuellement empilées par catégorie ----------
// donnees : [{ cle, label, total, segments: [{ couleur, nom, valeur }] }]
// choix / onChoisir (facultatifs) : mois sélectionné piloté de l'extérieur (vue en grand)
// valeurs : écrit le total au-dessus de chaque barre (vue en grand)
export function Barres({ donnees, titre, selectionInitiale = null, hauteur = 190, reference = null, libelleReference = 'Lissé', choix: choixExterne, onChoisir, valeurs = false }) {
  const [interne, setInterne] = useState(selectionInitiale)
  const pilote = choixExterne !== undefined
  const choix = pilote ? choixExterne : interne
  const setChoix = (c) => { setInterne(c); onChoisir?.(c) }
  const W = 600
  const H = hauteur
  const g = { h: 22, b: 30, l: 44, r: 6 }
  const maxVal = Math.max(0, reference || 0, ...donnees.map((d) => d.total))
  const { max, pas } = echelle(maxVal)
  const zoneH = H - g.h - g.b
  const zoneL = W - g.l - g.r
  const larg = zoneL / Math.max(1, donnees.length)
  const barL = Math.min(34, larg * 0.62)
  const y = (v) => g.h + zoneH - (v / max) * zoneH
  const ticks = []
  for (let v = 0; v <= max + 1e-9; v += pas) ticks.push(v)
  const actif = donnees.find((d) => d.cle === choix) || null

  return (
    <div>
      <p className="min-h-[2.4rem] text-sm text-slate-600" aria-live="polite">
        {actif ? (
          <>
            <span className="font-semibold text-slate-900">{actif.label}</span> · {euro(actif.total)}{actif.prevu && <span className="ml-1 text-xs text-slate-400">(prévision)</span>}
            {actif.segments?.length > 0 && (
              <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
                {actif.segments.filter((s) => s.valeur > 0).map((s) => (
                  <span key={s.nom + (s.prevu ? '-p' : '')} className="inline-flex items-center gap-1">
                    <span className="inline-block h-2 w-2 rounded-sm" style={{ background: s.couleur }} />
                    {s.nom}{s.prevu ? ' (à venir)' : ''} {euroRond(s.valeur)}
                  </span>
                ))}
              </span>
            )}
          </>
        ) : (
          <span className="text-slate-400">{titre || 'Touche une barre pour voir le détail'}</span>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={titre}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={g.l} x2={W - g.r} y1={y(v)} y2={y(v)} stroke={GRILLE} strokeWidth="1" />
            <text x={g.l - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill={TEXTE}>{compact(v)}</text>
          </g>
        ))}
        {reference > 0 && (
          <g>
            <line x1={g.l} x2={W - g.r} y1={y(reference)} y2={y(reference)} stroke="#0f172a" strokeWidth="1.5" strokeDasharray="6 4" />
            <text x={W - g.r} y={y(reference) - 5} textAnchor="end" fontSize="13" fontWeight="600" fill="#0f172a">{libelleReference} {euroRond(reference)}</text>
          </g>
        )}
        {donnees.map((d, i) => {
          const cx = g.l + larg * i + larg / 2
          let cumul = 0
          const segs = d.segments?.length ? d.segments : [{ couleur: COULEUR_PRIX, valeur: d.total, nom: '' }]
          const visibles = segs.filter((s) => s.valeur > 0)
          return (
            <g key={d.cle} opacity={choix && choix !== d.cle ? 0.45 : 1}>
              {visibles.map((s, k) => {
                const h = (s.valeur / max) * zoneH
                const yHaut = g.h + zoneH - ((cumul + s.valeur) / max) * zoneH
                cumul += s.valeur
                const dernier = k === visibles.length - 1
                // coins arrondis (4 px) seulement en haut de la pile
                const r = dernier ? Math.min(4, h / 2, barL / 2) : 0
                const x0 = cx - barL / 2
                const x1 = cx + barL / 2
                const chemin = `M${x0},${yHaut + h} V${yHaut + r} Q${x0},${yHaut} ${x0 + r},${yHaut} H${x1 - r} Q${x1},${yHaut} ${x1},${yHaut + r} V${yHaut + h} Z`
                return <path key={k} d={chemin} fill={s.couleur} fillOpacity={d.prevu || s.prevu ? 0.4 : 1} stroke={d.prevu || s.prevu ? s.couleur : FOND} strokeWidth="1.5" strokeDasharray={d.prevu || s.prevu ? '4 3' : undefined} />
              })}
              {valeurs && d.total > 0 && <text x={cx} y={y(d.total) - 5} textAnchor="middle" fontSize="11" fontWeight="600" fill="#334155">{compact(d.total)}</text>}
              <text x={cx} y={H - 8} textAnchor="middle" fontSize="13" fill={TEXTE}>{d.court || d.label}</text>
              <rect
                x={g.l + larg * i} y={0} width={larg} height={H}
                fill="transparent" className="cursor-pointer"
                onMouseEnter={pilote ? undefined : () => setInterne(d.cle)} onClick={() => setChoix(choix === d.cle ? null : d.cle)}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

// ---------- Courbe en escalier : évolution d'un prix ----------
// points : [{ date, valeur }] triés ; fin : date de fin de la courbe (aujourd'hui ou résiliation)
export function CourbePrix({ points, fin, escalier = true, libelleDate, hauteur = 190 }) {
  const [choix, setChoix] = useState(null)
  if (!points.length) return null
  const W = 600
  const H = hauteur
  const g = { h: 14, b: 26, l: 48, r: 14 }
  const t = (d) => new Date(`${d}T00:00:00`).getTime()
  const t0 = t(points[0].date)
  const t1 = Math.max(t(fin || points[points.length - 1].date), t(points[points.length - 1].date))
  const span = Math.max(1, t1 - t0)
  const vals = points.map((p) => p.valeur)
  const mini = Math.min(...vals)
  const maxi = Math.max(...vals)
  // axe qui ne démarre pas à zéro quand les prix varient peu : on voit mieux les hausses
  const marge = (maxi - mini) * 0.25 || maxi * 0.1 || 1
  const bas = Math.max(0, mini - marge)
  const { max: haut } = echelle(maxi + marge - bas, 3)
  const top = bas + haut
  const zoneH = H - g.h - g.b
  const x = (d) => g.l + ((t(d) - t0) / span) * (W - g.l - g.r)
  const y = (v) => g.h + zoneH - ((v - bas) / (top - bas)) * zoneH
  const ticks = [0, 1, 2, 3].map((i) => bas + ((top - bas) * i) / 3)

  let chemin = ''
  points.forEach((p, i) => {
    if (i === 0) chemin += `M${x(p.date)},${y(p.valeur)}`
    else chemin += escalier ? ` H${x(p.date)} V${y(p.valeur)}` : ` L${x(p.date)},${y(p.valeur)}`
  })
  if (escalier) chemin += ` H${x(fin || points[points.length - 1].date)}`
  const annees = []
  for (let a = Number(points[0].date.slice(0, 4)) + 1; a <= Number((fin || points[points.length - 1].date).slice(0, 4)); a++) annees.push(a)
  const pas = Math.ceil(annees.length / 6) || 1
  const actif = points.find((p) => p.date === choix) || null

  return (
    <div>
      <p className="min-h-[1.6rem] text-sm text-slate-600" aria-live="polite">
        {actif ? (
          <><span className="font-semibold text-slate-900">{euro(actif.valeur)}</span> · {libelleDate(actif.date)}</>
        ) : (
          <span className="text-slate-400">Touche un point pour voir le détail</span>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Évolution du prix">
        {ticks.map((v) => (
          <g key={v}>
            <line x1={g.l} x2={W - g.r} y1={y(v)} y2={y(v)} stroke={GRILLE} strokeWidth="1" />
            <text x={g.l - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill={TEXTE}>{Math.round(v * 10) / 10}</text>
          </g>
        ))}
        {annees.filter((_, i) => i % pas === 0).map((a) => (
          <text key={a} x={x(`${a}-01-01`)} y={H - 6} textAnchor="middle" fontSize="13" fill={TEXTE}>{a}</text>
        ))}
        <path d={chemin} fill="none" stroke={COULEUR_PRIX} strokeWidth="2" strokeLinejoin="round" />
        {points.map((p) => (
          <g key={p.date} onMouseEnter={() => setChoix(p.date)} onClick={() => setChoix(choix === p.date ? null : p.date)} className="cursor-pointer">
            <circle cx={x(p.date)} cy={y(p.valeur)} r="14" fill="transparent" />
            <circle cx={x(p.date)} cy={y(p.valeur)} r={choix === p.date ? 6 : 4.5} fill={COULEUR_PRIX} stroke={FOND} strokeWidth="2" />
          </g>
        ))}
      </svg>
    </div>
  )
}

// ---------- Classement : barres horizontales ----------
// lignes : [{ cle, nom, valeur, couleur, detail?, onClick? }]
export function Classement({ lignes, format = euroRond }) {
  const max = Math.max(1, ...lignes.map((l) => l.valeur))
  return (
    <ul className="space-y-2.5">
      {lignes.map((l) => {
        const Tag = l.onClick ? 'button' : 'div'
        return (
          <li key={l.cle}>
            <Tag type={l.onClick ? 'button' : undefined} onClick={l.onClick} className="block w-full text-left">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate font-medium text-slate-800">{l.nom}</span>
                <span className="shrink-0 tabular-nums text-slate-700">{format(l.valeur)}{l.detail && <span className="ml-1.5 text-xs text-slate-400">{l.detail}</span>}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full" style={{ width: `${Math.max(2, (l.valeur / max) * 100)}%`, background: l.couleur }} />
              </div>
            </Tag>
          </li>
        )
      })}
    </ul>
  )
}

// ---------- Deux barres côte à côte (ex. revenus et dépenses) ----------
// donnees : [{ cle, label, court, a, b, prevu }]
// ligneSolde : ajoute une ligne avec un point par période = a − b (ce qui reste en poche) ;
//              l'axe descend sous zéro si une période est négative.
export function BarresDuo({ donnees, nomA, nomB, couleurA, couleurB, titre, hauteur = 190, ligneSolde = false, nomSolde = 'Solde', choix: choixExterne, onChoisir, valeurs = false }) {
  const [interne, setInterne] = useState(null)
  const pilote = choixExterne !== undefined
  const choix = pilote ? choixExterne : interne
  const setChoix = (c) => { setInterne(c); onChoisir?.(c) }
  const W = 600
  const H = hauteur
  const g = { h: 22, b: 30, l: 44, r: 6 }
  const soldes = donnees.map((d) => d.a - d.b)
  const hautVal = Math.max(0, ...donnees.flatMap((d) => [d.a, d.b]), ...(ligneSolde ? soldes : []))
  const basVal = ligneSolde ? Math.min(0, ...soldes) : 0
  const { pas } = echelle(hautVal - basVal)
  const max = pas * Math.ceil(hautVal / pas) || pas
  // partie négative juste assez haute pour le mois le plus bas (pas une graduation entière de vide)
  const bas = basVal < 0 ? basVal - (max - basVal) * 0.1 : 0
  const zoneH = H - g.h - g.b
  const larg = (W - g.l - g.r) / Math.max(1, donnees.length)
  const barL = Math.min(valeurs ? 24 : 18, larg * 0.36)
  const y = (v) => g.h + zoneH - ((v - bas) / (max - bas)) * zoneH
  const ticks = []
  for (let v = -pas * Math.floor(-bas / pas); v <= max + 1e-9; v += pas) ticks.push(Math.round(v * 100) / 100)
  const actif = donnees.find((d) => d.cle === choix) || null
  const solde = actif ? actif.a - actif.b : 0
  const cx = (i) => g.l + larg * i + larg / 2
  const COULEUR_SOLDE = '#0f172a'

  const barre = (d, x, v, couleur) => {
    if (v <= 0) return null
    const yh = y(v)
    const h = y(0) - yh
    const r = Math.min(3, h / 2, barL / 2)
    return (
      <path
        d={`M${x},${yh + h} V${yh + r} Q${x},${yh} ${x + r},${yh} H${x + barL - r} Q${x + barL},${yh} ${x + barL},${yh + r} V${yh + h} Z`}
        fill={couleur} fillOpacity={d.prevu ? 0.4 : 1} stroke={d.prevu ? couleur : 'none'} strokeDasharray={d.prevu ? '4 3' : undefined} strokeWidth="1.5"
      />
    )
  }
  // ligne du solde : trait plein sur le passé, pointillé sur les périodes à venir
  const segmentsSolde = donnees.slice(1).map((d, k) => ({ x1: cx(k), y1: y(soldes[k]), x2: cx(k + 1), y2: y(soldes[k + 1]), prevu: d.prevu }))

  return (
    <div>
      <p className="min-h-[2.4rem] text-sm text-slate-600" aria-live="polite">
        {actif ? (
          <>
            <span className="font-semibold text-slate-900">{actif.label}</span>{actif.prevu && <span className="ml-1 text-xs text-slate-400">(à venir)</span>}
            <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-slate-500">
              <span>{nomA} {euroRond(actif.a)}</span>
              <span>{nomB} {euroRond(actif.b)}</span>
              <span className={`font-semibold ${solde >= 0 ? 'text-green-700' : 'text-red-600'}`}>{nomSolde} {solde > 0 ? '+' : ''}{euroRond(solde)}</span>
            </span>
          </>
        ) : (
          <span className="text-slate-400">{titre || 'Touche une période pour voir le détail'}</span>
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={titre}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={g.l} x2={W - g.r} y1={y(v)} y2={y(v)} stroke={v === 0 && bas < 0 ? '#94a3b8' : GRILLE} strokeWidth="1" />
            <text x={g.l - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill={TEXTE}>{v < 0 ? `−${compact(-v)}` : compact(v)}</text>
          </g>
        ))}
        {donnees.map((d, i) => (
          <g key={d.cle} opacity={choix && choix !== d.cle ? 0.45 : 1}>
            {barre(d, cx(i) - barL - 1, d.a, couleurA)}
            {barre(d, cx(i) + 1, d.b, couleurB)}
            <text x={cx(i)} y={H - 8} textAnchor="middle" fontSize="13" fill={TEXTE}>{d.court || d.label}</text>
          </g>
        ))}
        {ligneSolde && donnees.length > 0 && (
          <g pointerEvents="none">
            {segmentsSolde.map((sg, k) => (
              <line key={k} x1={sg.x1} y1={sg.y1} x2={sg.x2} y2={sg.y2} stroke={COULEUR_SOLDE} strokeWidth="2" strokeOpacity={sg.prevu ? 0.55 : 0.9} strokeDasharray={sg.prevu ? '5 4' : undefined} />
            ))}
            {donnees.map((d, i) => {
              const v = soldes[i]
              const couleur = v >= 0 ? '#16a34a' : '#dc2626'
              const sel = choix === d.cle
              return (
                <g key={d.cle} opacity={choix && !sel ? 0.5 : 1}>
                  <circle cx={cx(i)} cy={y(v)} r={sel ? 6.5 : 5} fill={d.prevu ? '#fff' : couleur} stroke={couleur} strokeWidth="2.5" />
                  {(valeurs || sel) && (
                    <text x={cx(i)} y={v >= 0 ? y(v) - 10 : y(v) + 20} textAnchor="middle" fontSize="11" fontWeight="700" fill={couleur} stroke="#fff" strokeWidth="3" paintOrder="stroke">
                      {v > 0 ? '+' : v < 0 ? '−' : ''}{compact(Math.abs(v))}
                    </text>
                  )}
                </g>
              )
            })}
          </g>
        )}
        {donnees.map((d, i) => (
          <rect key={d.cle} x={g.l + larg * i} y={0} width={larg} height={H} fill="transparent" className="cursor-pointer" onMouseEnter={pilote ? undefined : () => setInterne(d.cle)} onClick={() => setChoix(choix === d.cle ? null : d.cle)} />
        ))}
      </svg>
      <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
        <li className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: couleurA }} />{nomA}</li>
        <li className="inline-flex items-center gap-1.5 text-xs text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: couleurB }} />{nomB}</li>
        {ligneSolde && (
          <li className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <svg width="22" height="10" aria-hidden="true"><line x1="0" y1="5" x2="22" y2="5" stroke={COULEUR_SOLDE} strokeWidth="2" /><circle cx="11" cy="5" r="3.5" fill="#16a34a" /></svg>
            {nomSolde} (vert = en plus, rouge = en moins)
          </li>
        )}
      </ul>
    </div>
  )
}
