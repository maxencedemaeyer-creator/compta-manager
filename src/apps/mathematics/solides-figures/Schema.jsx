import { memo, useMemo } from 'react'
import { H, L } from './diagrammes.js'
import { DefsFormes, FORMES, NEUTRE, nomForme } from './formes.jsx'
import { ancetres, assombrir, eclaircir, etapeDe, geometrie } from './outils.js'

// =============================================================
//  Le dessin d'un diagramme : des boîtes 3D emboîtées (SVG) avec,
//  dedans, les formes d'exemple (fixes, jamais déplacées).
//  Chaque boîte apparaît à son étape (animation par CSS, voir .sf-rev).
// =============================================================

// Une boîte : dalle épaisse (face du dessus + tranche foncée) avec reflet.
//  - `bande` (lignes/colonnes d'un tableau) : simple cadre teinté, transparent
//  - `inter` (intersection) : hachures des couleurs des deux boîtes parentes → « dans les deux à la fois »
function Boite({ e, r, visible, profondeur, flash, allume, estompe }) {
  const c = e.couleur
  const epais = profondeur === 0 ? 11 : profondeur === 1 ? 9 : 7
  const rayon = profondeur === 0 ? 34 : profondeur === 1 ? 28 : e.inter ? 16 : 22
  const trait = (profondeur === 0 ? 5 : 4) + (allume ? 3 : 0)
  const cls = `sf-rev ${visible ? 'on' : ''} ${flash ? 'sf-flash' : ''} ${estompe ? 'sf-estompe' : ''}`
  if (e.bande) {
    return (
      <g className={cls}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} rx="22" fill={c} fillOpacity=".11" stroke={c} strokeWidth={trait} />
      </g>
    )
  }
  if (e.impossible) {
    return (
      <g className={cls}>
        <rect x={r.x + 6} y={r.y + 6} width={r.w - 12} height={r.h - 12} rx="14" fill="url(#sf-impossible)" stroke="#94a3b8" strokeWidth="3" strokeDasharray="8 7" />
        <text x={r.x + r.w / 2} y={r.y + r.h / 2 - 4} textAnchor="middle" fontSize="44" className="sf-croix">✕</text>
        <text x={r.x + r.w / 2} y={r.y + r.h / 2 + 30} textAnchor="middle" fontSize="15" className="sf-texte-imp">
          {e.texte}
        </text>
      </g>
    )
  }
  return (
    <g className={cls} style={{ '--c': c }}>
      <rect x={r.x} y={r.y + epais} width={r.w} height={r.h} rx={rayon} fill={assombrir(c, 0.32)} />
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rayon} fill={`url(#sf-b-${c.slice(1)})`} stroke={c} strokeWidth={trait} />
      <rect x={r.x + 5} y={r.y + 5} width={r.w - 10} height={r.h - 10} rx={Math.max(rayon - 5, 8)} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.5" />
    </g>
  )
}

// L'étiquette (pastille colorée posée sur le bord haut de la boîte)
function Etiquette({ e, r, visible, estompe }) {
  const taille = e.taille || 24
  const c = e.couleur
  const x = e.lx ?? r.x + r.w / 2
  const y = e.ly ?? r.y
  const w = e.nom.length * taille * 0.5 + 30
  const h = taille + 16
  return (
    <g className={`sf-rev ${visible ? 'on' : ''} ${estompe ? 'sf-estompe' : ''}`} pointerEvents="none">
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

// Le recouvrement de deux boîtes (ex. losanges ∩ rectangles) : hachures des deux couleurs
// et contours des deux boîtes, visibles dès que les deux boîtes sont là, pour qu'on voie
// que ce qui est au milieu est DANS les deux à la fois.
function Contours({ e, rect, parId, visible, estompe }) {
  const r = rect(e)
  const idc = `sf-cl-${e.id}`
  return (
    <g className={`sf-rev ${visible ? 'on' : ''} ${estompe ? 'sf-estompe' : ''}`} pointerEvents="none">
      <clipPath id={idc}>
        <rect x={r.x - 3} y={r.y - 3} width={r.w + 6} height={r.h + 6} />
      </clipPath>
      <g clipPath={`url(#${idc})`}>
        <rect x={r.x} y={r.y} width={r.w} height={r.h} fill={`url(#sf-h-${e.id})`} />
        {e.inter.map((id) => {
          const p = parId.get(id)
          const rp = rect(p)
          return <rect key={id} x={rp.x} y={rp.y} width={rp.w} height={rp.h} rx="26" fill="none" stroke={p.couleur} strokeWidth="5" />
        })}
      </g>
    </g>
  )
}

function Schema({ diagramme, etape, toutVoir, places, pulse, noms, onZoom, flashId, svgRef, onSvgClick, choix, onChoisir }) {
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

  // Forme touchée : on allume toutes les boîtes qui la contiennent, on estompe le reste
  const allumes = useMemo(() => {
    const f = choix && diagramme.formes.find((x) => x.id === choix)
    return f ? ancetres(diagramme, f.maison) : null
  }, [choix, diagramme])
  const estompe = (id) => !!allumes && !allumes.has(id)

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
        {couleurs.map((c) => (
          <linearGradient key={c} id={`sf-b-${c.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={eclaircir(c, 0.93)} />
            <stop offset="1" stopColor={eclaircir(c, 0.8)} />
          </linearGradient>
        ))}
      </defs>
      {diagramme.ensembles
        .filter((e) => e.inter && !e.impossible)
        .map((e) => (
          <pattern key={e.id} id={`sf-h-${e.id}`} width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="16" fill={diagramme.ensembles.find((x) => x.id === e.inter[0]).couleur} fillOpacity=".3" />
            <rect x="8" width="8" height="16" fill={diagramme.ensembles.find((x) => x.id === e.inter[1]).couleur} fillOpacity=".3" />
          </pattern>
        ))}
      <pattern id="sf-impossible" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="14" height="14" fill="#f1f5f9" />
        <rect width="5" height="14" fill="#cbd5e1" />
      </pattern>
      <DefsFormes couleur={NEUTRE} />

      {/* 1. les boîtes, des plus grandes aux plus petites */}
      {diagramme.ensembles.map((e) => (
        <Boite key={e.id} e={e} r={rect(e)} visible={visible(e.id)} profondeur={profondeur.get(e.id)} flash={flashId === e.id} allume={!!allumes && allumes.has(e.id)} estompe={estompe(e.id)} />
      ))}

      {diagramme.ensembles
        .filter((e) => e.inter && !e.impossible)
        .map((e) => (
          <Contours key={`c-${e.id}`} e={e} rect={rect} parId={parId} visible={e.inter.every((i) => visible(i))} estompe={estompe(e.id)} />
        ))}

      {/* 2. les formes d'exemple, toujours à leur place */}
      {diagramme.formes.map((f) => {
        const def = FORMES[f.forme]
        const montre = !places || places.has(f.id)
        const pulser = pulse && pulse.ids.has(f.id)
        const couleurPulse = pulse?.couleur
        return (
          <g
            key={f.id}
            transform={`translate(${f.x} ${f.y})`}
            className={`sf-forme ${montre ? 'on' : ''} ${onChoisir ? 'sf-cliquable' : ''} ${choix && choix !== f.id ? 'sf-estompe' : ''}`}
            onClick={onChoisir ? (ev) => (ev.stopPropagation(), onChoisir(choix === f.id ? null : f.id)) : undefined}
          >
            {onChoisir && <circle r={Math.max(46 * f.s, 34)} fill="transparent" />}
            {choix === f.id && <circle r={Math.max(54 * f.s, 40)} className="sf-anneau" />}
            <g
              key={pulser ? pulse.cle : 'p'}
              className={pulser ? 'sf-pulse' : ''}
              style={pulser ? { '--pc': couleurPulse } : undefined}
            >
              <g transform={`rotate(${f.rot || 0}) scale(${(f.flip ? -1 : 1) * f.s} ${f.s})`}>
                {def.art(NEUTRE)}
              </g>
            </g>
            {noms && montre && (
              <text y={52 * f.s + 14} textAnchor="middle" className="sf-nom-forme" fontSize="15">
                {nomForme(f.forme, diagramme.niveau)}
              </text>
            )}
          </g>
        )
      })}

      {/* 3. les étiquettes et les loupes, par-dessus tout */}
      {diagramme.ensembles
        .filter((e) => !e.sansEtiquette)
        .map((e) => (
          <Etiquette key={`l-${e.id}`} e={e} r={rect(e)} visible={visible(e.id)} estompe={estompe(e.id)} />
        ))}
      {diagramme.ensembles
        .filter((e) => e.zoom && onZoom)
        .map((e) => (
          <Loupe key={`z-${e.id}`} e={e} r={rect(e)} visible={visible(e.id) && !toutVoir} onZoom={onZoom} />
        ))}
    </svg>
  )
}

export default memo(Schema)
