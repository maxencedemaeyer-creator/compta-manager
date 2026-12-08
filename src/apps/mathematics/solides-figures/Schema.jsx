import { memo, useMemo } from 'react'
import { H, L } from './diagrammes.js'
import { DefsFormes, FORMES, NEUTRE } from './formes.jsx'
import { ancetres, assombrir, eclaircir, etapeDe, geometrie } from './outils.js'

// =============================================================
//  Le dessin d'un diagramme : des boîtes 3D emboîtées (SVG) avec,
//  dedans, les formes d'exemple (fixes, jamais déplacées).
//  Chaque boîte apparaît à son étape (animation par CSS, voir .sf-rev).
// =============================================================

// Une boîte : dalle épaisse (face du dessus + tranche foncée) avec reflet
function Boite({ e, r, visible, profondeur, flash }) {
  const c = e.couleur
  const epais = profondeur === 0 ? 11 : profondeur === 1 ? 9 : 7
  const rayon = profondeur === 0 ? 34 : profondeur === 1 ? 28 : 22
  const venn = !!e.inter
  return (
    <g className={`sf-rev ${visible ? 'on' : ''} ${flash ? 'sf-flash' : ''}`} style={{ '--c': c }}>
      <g filter="url(#sf-ombre)">
        <rect x={r.x} y={r.y + epais} width={r.w} height={r.h} rx={rayon} fill={assombrir(c, 0.32)} />
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rayon} fill={`url(#sf-b-${c.slice(1)})`} fillOpacity={venn ? 0.94 : 1} stroke={c} strokeWidth={profondeur === 0 ? 5 : 4} />
      </g>
      <rect x={r.x + 5} y={r.y + 5} width={r.w - 10} height={r.h - 10} rx={Math.max(rayon - 5, 8)} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" />
    </g>
  )
}

// L'étiquette (pastille colorée posée sur le bord haut de la boîte)
function Etiquette({ e, r, visible }) {
  const taille = e.taille || 24
  const c = e.couleur
  const x = e.lx ?? r.x + r.w / 2
  const y = e.ly ?? r.y
  const w = e.nom.length * taille * 0.5 + 30
  const h = taille + 16
  return (
    <g className={`sf-rev ${visible ? 'on' : ''}`} pointerEvents="none">
      <rect x={x - w / 2} y={y - h / 2 + 4} width={w} height={h} rx={h / 2} fill={assombrir(c, 0.4)} />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={c} stroke="#fff" strokeWidth="3" />
      <rect x={x - w / 2 + 8} y={y - h / 2 + 4} width={w - 16} height={h * 0.34} rx={h * 0.17} fill="#fff" opacity=".22" />
      <text x={x} y={y + taille * 0.34} textAnchor="middle" fontSize={taille} className="sf-etiquette">
        {e.nom}
      </text>
    </g>
  )
}

// La loupe qui ouvre un diagramme plus détaillé
function Loupe({ e, r, visible, onZoom }) {
  const x = r.x + r.w - 26
  const y = r.y
  return (
    <g transform={`translate(${x} ${y})`}>
      <g
        className={`sf-rev sf-loupe ${visible ? 'on' : ''}`}
        role="button"
        tabIndex={visible ? 0 : -1}
        aria-label={`Explorer : ${e.nom}`}
        onClick={() => onZoom(e.zoom)}
        onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onZoom(e.zoom))}
        style={{ pointerEvents: visible ? 'auto' : 'none' }}
      >
        <title>Explorer : {e.nom}</title>
        <circle r="21" fill={assombrir(e.couleur, 0.4)} cy="3" />
        <circle r="21" fill="#fff" stroke={e.couleur} strokeWidth="4" />
        <circle cx="-2" cy="-2" r="7.5" fill="none" stroke={e.couleur} strokeWidth="3.4" />
        <path d="M3.5 3.5 L10 10" stroke={e.couleur} strokeWidth="4" strokeLinecap="round" />
        <circle r="26" fill="transparent" />
      </g>
    </g>
  )
}

// Contours des deux boîtes parentes, vus à l'intérieur de l'intersection (effet « Venn »)
function Contours({ e, rect, parId, visible }) {
  const r = rect(e)
  const idc = `sf-cl-${e.id}`
  return (
    <g className={`sf-rev ${visible ? 'on' : ''}`} pointerEvents="none">
      <clipPath id={idc}>
        <rect x={r.x - 3} y={r.y - 3} width={r.w + 6} height={r.h + 6} />
      </clipPath>
      <g clipPath={`url(#${idc})`}>
        {e.inter.map((id) => {
          const p = parId.get(id)
          const rp = rect(p)
          return <rect key={id} x={rp.x} y={rp.y} width={rp.w} height={rp.h} rx="26" fill="none" stroke={p.couleur} strokeWidth="4" />
        })}
      </g>
    </g>
  )
}

function Schema({ diagramme, etape, toutVoir, places, pulse, noms, onZoom, flashId, svgRef, onSvgClick }) {
  const { rect, parId } = useMemo(() => geometrie(diagramme), [diagramme])
  const etapes = useMemo(() => etapeDe(diagramme), [diagramme])
  const ancMaison = useMemo(() => new Map(diagramme.formes.map((f) => [f.id, ancetres(diagramme, f.maison)])), [diagramme])

  // Profondeur d'emboîtement (pour l'épaisseur des boîtes)
  const profondeur = useMemo(() => {
    const m = new Map()
    const calc = (e) => {
      if (m.has(e.id)) return m.get(e.id)
      const ps = (e.parents || []).map((p) => calc(diagramme.ensembles.find((x) => x.id === p)))
      const v = ps.length ? Math.max(...ps) + 1 : 0
      m.set(e.id, v)
      return v
    }
    diagramme.ensembles.forEach(calc)
    return m
  }, [diagramme])

  const visible = (id) => toutVoir || etapes.get(id) <= etape
  const couleurs = [...new Set(diagramme.ensembles.map((e) => e.couleur))]

  return (
    <svg
      ref={svgRef}
      className="sf-svg"
      viewBox={`0 -18 ${L} ${H + 18}`}
      role="img"
      aria-label={diagramme.titre}
      onClick={onSvgClick}
    >
      <defs>
        <filter id="sf-ombre" x="-5%" y="-5%" width="110%" height="115%">
          <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#1b1f4b" floodOpacity=".22" />
        </filter>
        {couleurs.map((c) => (
          <linearGradient key={c} id={`sf-b-${c.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={eclaircir(c, 0.93)} />
            <stop offset="1" stopColor={eclaircir(c, 0.8)} />
          </linearGradient>
        ))}
      </defs>
      <DefsFormes couleur={NEUTRE} />

      {/* 1. les boîtes, des plus grandes aux plus petites */}
      {diagramme.ensembles.map((e) => (
        <Boite key={e.id} e={e} r={rect(e)} visible={visible(e.id)} profondeur={profondeur.get(e.id)} flash={flashId === e.id} />
      ))}

      {diagramme.ensembles
        .filter((e) => e.inter)
        .map((e) => (
          <Contours key={`c-${e.id}`} e={e} rect={rect} parId={parId} visible={visible(e.id)} />
        ))}

      {/* 2. les formes d'exemple, toujours à leur place */}
      {diagramme.formes.map((f) => {
        const def = FORMES[f.forme]
        const montre = !places || places.has(f.id)
        const pulser = pulse && pulse.ids.has(f.id)
        const couleurPulse = pulse?.couleur
        return (
          <g key={f.id} transform={`translate(${f.x} ${f.y})`} className={`sf-forme ${montre ? 'on' : ''}`}>
            <g
              key={pulser ? pulse.cle : 'p'}
              className={pulser ? 'sf-pulse' : ''}
              style={pulser ? { '--pc': couleurPulse } : undefined}
            >
              <g transform={`rotate(${f.rot || 0}) scale(${(f.flip ? -1 : 1) * f.s} ${f.s})`} filter="url(#sf-ombre-forme)">
                {def.art(NEUTRE)}
              </g>
            </g>
            {noms && montre && (
              <text y={52 * f.s + 14} textAnchor="middle" className="sf-nom-forme" fontSize="15">
                {def.nom}
              </text>
            )}
          </g>
        )
      })}

      {/* 3. les étiquettes et les loupes, par-dessus tout */}
      {diagramme.ensembles.map((e) => (
        <Etiquette key={`l-${e.id}`} e={e} r={rect(e)} visible={visible(e.id)} />
      ))}
      {diagramme.ensembles
        .filter((e) => e.zoom && onZoom)
        .map((e) => (
          <Loupe key={`z-${e.id}`} e={e} r={rect(e)} visible={visible(e.id) && !toutVoir} onZoom={onZoom} />
        ))}
      <defs>
        <filter id="sf-ombre-forme" x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1b1f4b" floodOpacity=".28" />
        </filter>
      </defs>
    </svg>
  )
}

export default memo(Schema)
