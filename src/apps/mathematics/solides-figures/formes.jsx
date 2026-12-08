import { assombrir, eclaircir } from './outils.js'

// =============================================================
//  Les dessins des formes (figures plates et solides), tous centrés
//  sur (0, 0) dans un carré d'environ 100 × 100.
//  Une forme = { nom, dim: '2d' | '3d', art(c) } où c est la couleur de base.
// =============================================================
export const NEUTRE = '#fbbf24'

const pts = (liste) => liste.map((p) => p.join(',')).join(' ')
const regulier = (n, r, depart = -90) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((depart + (360 / n) * i) * Math.PI) / 180
    return [+(r * Math.cos(a)).toFixed(1), +(r * Math.sin(a)).toFixed(1)]
  })

// Figure plate : dégradé, contour foncé, petit reflet intérieur
function Plat({ points, c }) {
  const cx = points.reduce((s, p) => s + p[0], 0) / points.length
  const cy = points.reduce((s, p) => s + p[1], 0) / points.length
  return (
    <g strokeLinejoin="round">
      <polygon points={pts(points)} fill={`url(#sf-f-${c.slice(1)})`} stroke={assombrir(c, 0.45)} strokeWidth="3.4" />
      <polygon
        points={pts(points)}
        fill="none"
        stroke="#fff"
        strokeOpacity=".55"
        strokeWidth="2"
        transform={`translate(${cx} ${cy}) scale(.84) translate(${-cx} ${-cy})`}
      />
    </g>
  )
}
const plat = (points) => (c) => <Plat points={points} c={c} />

// Face d'un solide
const Face = ({ p, f, c }) => (
  <polygon points={pts(p)} fill={f} stroke={assombrir(c, 0.5)} strokeWidth="2.6" strokeLinejoin="round" />
)
const Cache = ({ d, c }) => (
  <path d={d} fill="none" stroke={assombrir(c, 0.4)} strokeWidth="2" strokeDasharray="4 4" strokeLinecap="round" opacity=".55" />
)
const tons = (c) => ({ clair: eclaircir(c, 0.55), moyen: c, fonce: assombrir(c, 0.22) })

// Pavé (vue en perspective cavalière) : face avant l×h, profondeur (dx, -dy)
function Pave({ c, x0, y0, l, h, dx, dy }) {
  const t = tons(c)
  const x1 = x0 + l
  const y1 = y0 + h
  return (
    <g>
      <Face c={c} f={t.moyen} p={[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]} />
      <Face c={c} f={t.clair} p={[[x0, y0], [x1, y0], [x1 + dx, y0 - dy], [x0 + dx, y0 - dy]]} />
      <Face c={c} f={t.fonce} p={[[x1, y0], [x1 + dx, y0 - dy], [x1 + dx, y1 - dy], [x1, y1]]} />
    </g>
  )
}

function PrismeTri({ c }) {
  const t = tons(c)
  const A = [-40, 32]
  const B = [4, 32]
  const C = [-18, -16]
  const d = [32, -24]
  const add = (p) => [p[0] + d[0], p[1] + d[1]]
  const [A2, B2, C2] = [add(A), add(B), add(C)]
  return (
    <g>
      <Face c={c} f={t.clair} p={[B, C, C2, B2]} />
      <Face c={c} f={t.moyen} p={[A, B, C]} />
      <Cache c={c} d={`M${A2[0]},${A2[1]} L${B2[0]},${B2[1]} M${A2[0]},${A2[1]} L${C2[0]},${C2[1]} M${A2[0]},${A2[1]} L${A[0]},${A[1]}`} />
    </g>
  )
}

function PyramideCarree({ c }) {
  const t = tons(c)
  const S = [0, -46]
  const g = [-44, 14]
  const f = [-6, 38]
  const d = [44, 14]
  const a = [6, -6]
  return (
    <g>
      <Face c={c} f={t.clair} p={[S, g, f]} />
      <Face c={c} f={t.fonce} p={[S, f, d]} />
      <Cache c={c} d={`M${a[0]},${a[1]} L${g[0]},${g[1]} M${a[0]},${a[1]} L${d[0]},${d[1]} M${a[0]},${a[1]} L${S[0]},${S[1]}`} />
    </g>
  )
}

function PyramideTri({ c }) {
  const t = tons(c)
  const S = [-2, -46]
  const g = [-42, 24]
  const f = [4, 40]
  const d = [42, 10]
  return (
    <g>
      <Face c={c} f={t.clair} p={[S, g, f]} />
      <Face c={c} f={t.fonce} p={[S, f, d]} />
      <Cache c={c} d={`M${g[0]},${g[1]} L${d[0]},${d[1]}`} />
    </g>
  )
}

function Cylindre({ c, id }) {
  const t = tons(c)
  return (
    <g strokeLinejoin="round">
      <path d="M-32,-30 L-32,30 A32,11 0 0 0 32,30 L32,-30 Z" fill={`url(#sf-h-${c.slice(1)})`} stroke={assombrir(c, 0.5)} strokeWidth="2.6" />
      <ellipse cx="0" cy="-30" rx="32" ry="11" fill={t.clair} stroke={assombrir(c, 0.5)} strokeWidth="2.6" />
    </g>
  )
}

function Cone({ c }) {
  return (
    <g strokeLinejoin="round">
      <path d="M0,-46 L-36,28 A36,12 0 0 0 36,28 Z" fill={`url(#sf-h-${c.slice(1)})`} stroke={assombrir(c, 0.5)} strokeWidth="2.6" />
    </g>
  )
}

function Sphere({ c }) {
  return (
    <g>
      <circle r="41" fill={`url(#sf-r-${c.slice(1)})`} stroke={assombrir(c, 0.5)} strokeWidth="2.6" />
      <ellipse cx="-14" cy="-17" rx="11" ry="7" fill="#fff" opacity=".6" transform="rotate(-35 -14 -17)" />
    </g>
  )
}

function Cercle({ c }) {
  return <circle r="38" fill="none" stroke={assombrir(c, 0.45)} strokeWidth="7" />
}
function Disque({ c }) {
  return (
    <g>
      <circle r="41" fill={`url(#sf-f-${c.slice(1)})`} stroke={assombrir(c, 0.45)} strokeWidth="3.4" />
      <circle r="34" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
    </g>
  )
}

const tri = (nom, points) => ({ nom, dim: '2d', pts: points, art: plat(points) })

export const FORMES = {
  // quadrilatères
  'quad-quelconque': { nom: 'quadrilatère quelconque', dim: '2d', art: plat([[-44, -22], [18, -40], [44, 12], [-20, 38]]) },
  'quad-quelconque2': { nom: 'quadrilatère quelconque', dim: '2d', art: plat([[-42, -30], [40, -14], [28, 36], [-34, 22]]) },
  trapeze: { nom: 'trapèze', dim: '2d', art: plat([[-34, -26], [10, -26], [46, 26], [-46, 26]]) },
  'trapeze-isocele': { nom: 'trapèze isocèle', dim: '2d', art: plat([[-24, -26], [24, -26], [46, 26], [-46, 26]]) },
  'trapeze-rectangle': { nom: 'trapèze rectangle', dim: '2d', art: plat([[-40, -26], [10, -26], [40, 26], [-40, 26]]) },
  parallelogramme: { nom: 'parallélogramme', dim: '2d', art: plat([[-30, -26], [50, -26], [30, 26], [-50, 26]]) },
  'parallelogramme-haut': { nom: 'parallélogramme', dim: '2d', art: plat([[-34, -40], [14, -26], [34, 40], [-14, 26]]) },
  losange: { nom: 'losange', dim: '2d', art: plat([[0, -44], [29, 0], [0, 44], [-29, 0]]) },
  'losange-plat': { nom: 'losange', dim: '2d', art: plat([[-48, 0], [0, -27], [48, 0], [0, 27]]) },
  rectangle: { nom: 'rectangle', dim: '2d', art: plat([[-46, -28], [46, -28], [46, 28], [-46, 28]]) },
  carre: { nom: 'carré', dim: '2d', art: plat([[-34, -34], [34, -34], [34, 34], [-34, 34]]) },
  // triangles : nom = « côtés angles » (vérifié par les tests, voir classerTriangle)
  'tri-equilateral': tri('équilatéral acutangle', [[0, -42], [46, 38], [-46, 38]]),
  'tri-isocele': tri('isocèle acutangle', [[0, -46], [28, 36], [-28, 36]]),
  'tri-isocele-obtus': tri('isocèle obtusangle', [[-50, 22], [50, 22], [0, -18]]),
  'tri-rect-isocele': tri('isocèle rectangle', [[-36, -36], [-36, 36], [36, 36]]),
  'tri-scalene': tri('scalène acutangle', [[-46, 32], [46, 32], [26, -38]]),
  'tri-scalene2': tri('scalène acutangle', [[-44, 34], [40, 6], [-8, -40]]),
  'tri-rectangle': tri('scalène rectangle', [[-40, -30], [-40, 30], [50, 30]]),
  'tri-rectangle-long': tri('scalène rectangle', [[-48, -14], [-48, 26], [48, 26]]),
  'tri-scalene-obtus': tri('scalène obtusangle', [[-46, 26], [46, 26], [-18, -6]]),
  // autres polygones
  pentagone: { nom: 'pentagone', dim: '2d', art: plat(regulier(5, 44)) },
  hexagone: { nom: 'hexagone', dim: '2d', art: plat(regulier(6, 44, 0)) },
  decagone: { nom: 'décagone', dim: '2d', art: plat(regulier(10, 44)) },
  octogone: { nom: 'octogone', dim: '2d', art: plat(regulier(8, 44, -67.5)) },
  // figures à bord courbe
  cercle: { nom: 'cercle', dim: '2d', art: (c) => <Cercle c={c} /> },
  disque: { nom: 'disque', dim: '2d', art: (c) => <Disque c={c} /> },
  // solides
  cube: { nom: 'cube', dim: '3d', art: (c) => <Pave c={c} x0={-34} y0={-14} l={48} h={48} dx={24} dy={24} /> },
  pave: { nom: 'parallélépipède rectangle', dim: '3d', art: (c) => <Pave c={c} x0={-44} y0={-8} l={64} h={42} dx={26} dy={24} /> },
  'pave-haut': { nom: 'parallélépipède rectangle', dim: '3d', art: (c) => <Pave c={c} x0={-30} y0={-22} l={36} h={64} dx={22} dy={20} /> },
  'prisme-tri': { nom: 'prisme à base triangulaire', dim: '3d', art: (c) => <PrismeTri c={c} /> },
  'pyramide-carree': { nom: 'pyramide à base carrée', dim: '3d', art: (c) => <PyramideCarree c={c} /> },
  'pyramide-tri': { nom: 'pyramide à base triangulaire', dim: '3d', art: (c) => <PyramideTri c={c} /> },
  cylindre: { nom: 'cylindre', dim: '3d', art: (c) => <Cylindre c={c} /> },
  cone: { nom: 'cône', dim: '3d', art: (c) => <Cone c={c} /> },
  sphere: { nom: 'sphère', dim: '3d', art: (c) => <Sphere c={c} /> },
}

// Les dégradés utilisés par les formes (une seule fois par <svg>)
export function DefsFormes({ couleur = NEUTRE }) {
  const k = couleur.slice(1)
  return (
    <defs>
      <linearGradient id={`sf-f-${k}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={eclaircir(couleur, 0.5)} />
        <stop offset="1" stopColor={couleur} />
      </linearGradient>
      <linearGradient id={`sf-h-${k}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor={assombrir(couleur, 0.18)} />
        <stop offset=".35" stopColor={eclaircir(couleur, 0.5)} />
        <stop offset="1" stopColor={assombrir(couleur, 0.28)} />
      </linearGradient>
      <radialGradient id={`sf-r-${k}`} cx=".36" cy=".3" r=".85">
        <stop offset="0" stopColor={eclaircir(couleur, 0.7)} />
        <stop offset=".55" stopColor={couleur} />
        <stop offset="1" stopColor={assombrir(couleur, 0.35)} />
      </radialGradient>
    </defs>
  )
}

// Une forme seule dans son petit <svg> (pastille de défi, fantôme glissé…)
export function FormeSeule({ forme, taille = 100, couleur = NEUTRE, rot = 0, flip = false, echelle = 1 }) {
  const f = FORMES[forme]
  return (
    <svg width={taille} height={taille} viewBox="-60 -60 120 120" aria-label={f.nom} style={{ overflow: 'visible' }}>
      <DefsFormes couleur={couleur} />
      <g transform={`rotate(${rot}) scale(${flip ? -echelle : echelle} ${echelle})`}>{f.art(couleur)}</g>
    </svg>
  )
}

// =============================================================
//  Programme : l'année (3 à 6) à partir de laquelle une forme est au programme
//  (Référentiel de mathématiques 2022, voir ../../programme/). 3 par défaut.
// =============================================================
const NIVEAU = {
  parallelogramme: 4, 'parallelogramme-haut': 4, losange: 4, 'losange-plat': 4,
  trapeze: 5, 'trapeze-isocele': 5, 'trapeze-rectangle': 5,
  'tri-scalene': 5, 'tri-scalene2': 5, 'tri-scalene-obtus': 5,
  'prisme-tri': 5,
  pentagone: 6, hexagone: 6, octogone: 6, decagone: 6, disque: 6,
}
for (const [id, f] of Object.entries(FORMES)) f.niveau = NIVEAU[id] ?? 3

// Le nom d'une forme à un niveau donné : avant la 5e, un triangle n'a que
// les noms vus en classe (isocèle, équilatéral, rectangle), pas « acutangle », « obtusangle », « scalène ».
export function nomForme(id, niveau = 6) {
  const f = FORMES[id]
  if (!f.pts || niveau >= 5) return f.nom
  const mots = f.nom.split(' ').filter((m) => ['équilatéral', 'isocèle', 'rectangle'].includes(m))
  return mots.length ? mots.join(' ') : 'triangle'
}
