// =============================================================
//  Outils purs (sans React) de « Classer les solides et figures » :
//  couleurs, géométrie des boîtes, parenté entre ensembles.
// =============================================================

// ----- couleurs -----
function versRgb(hex) {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
export function melanger(hexA, hexB, t) {
  const a = versRgb(hexA)
  const b = versRgb(hexB)
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t))
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`
}
export const eclaircir = (hex, t) => melanger(hex, '#ffffff', t)
export const assombrir = (hex, t) => melanger(hex, '#0b1030', t)

// ----- boîtes -----
// Un ensemble est soit une boîte { x, y, w, h }, soit l'intersection de deux autres (`inter: [a, b]`).
export function geometrie(diagramme) {
  const parId = new Map(diagramme.ensembles.map((e) => [e.id, e]))
  const memo = new Map()
  const rect = (e) => {
    if (memo.has(e.id)) return memo.get(e.id)
    let r
    if (e.inter) {
      const [a, b] = e.inter.map((id) => rect(parId.get(id)))
      const x = Math.max(a.x, b.x)
      const y = Math.max(a.y, b.y)
      r = { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y }
    } else r = { x: e.x, y: e.y, w: e.w, h: e.h }
    memo.set(e.id, r)
    return r
  }
  return { parId, rect }
}

export function contient(r, pt) {
  return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h
}

// Tous les ensembles qui contiennent un ensemble donné (lui-même compris)
export function ancetres(diagramme, id) {
  const { parId } = geometrie(diagramme)
  const vus = new Set()
  const monter = (i) => {
    if (vus.has(i)) return
    vus.add(i)
    const e = parId.get(i)
    ;(e?.parents || e?.inter || []).forEach(monter)
  }
  monter(id)
  return vus
}

// L'ensemble le plus précis (le plus petit) qui contient le point, ou null
export function plusProfond(diagramme, pt) {
  const { rect } = geometrie(diagramme)
  let meilleur = null
  let aire = Infinity
  for (const e of diagramme.ensembles) {
    if (e.masque) continue
    const r = rect(e)
    if (!contient(r, pt)) continue
    const a = r.w * r.h
    if (a < aire) {
      aire = a
      meilleur = e.id
    }
  }
  return meilleur
}

// Les formes d'un ensemble (celles dont l'ensemble « maison » est dedans)
export function formesDe(diagramme, id) {
  return diagramme.formes.filter((f) => ancetres(diagramme, f.maison).has(id))
}

// Les formes qui font « pulser » quand un ensemble apparaît
export function formesPourEnsembles(diagramme, ids) {
  return diagramme.formes.filter((f) => {
    const anc = ancetres(diagramme, f.maison)
    return ids.some((i) => anc.has(i))
  })
}

// Étape à laquelle apparaît chaque ensemble
export function etapeDe(diagramme) {
  const m = new Map()
  diagramme.etapes.forEach((e, i) => e.ensembles.forEach((id) => m.set(id, i)))
  return m
}

export function brasser(liste) {
  const t = [...liste]
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[t[i], t[j]] = [t[j], t[i]]
  }
  return t
}

// Classement d'un triangle d'après ses 3 sommets : [côtés, angles]
//  côtés : 'équilatéral' | 'isocèle' | 'scalène' ; angles : 'acutangle' | 'rectangle' | 'obtusangle'
export function classerTriangle(pts) {
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
  const [a, b, c] = [d(pts[1], pts[2]), d(pts[0], pts[2]), d(pts[0], pts[1])]
  const egal = (x, y) => Math.abs(x - y) / Math.max(x, y) < 0.02
  const egaux = [egal(a, b), egal(b, c), egal(a, c)].filter(Boolean).length
  const cotes = egaux === 3 ? 'équilatéral' : egaux >= 1 ? 'isocèle' : 'scalène'
  const [p, q, r] = [a, b, c].sort((x, y) => x - y)
  const cosMax = (p * p + q * q - r * r) / (2 * p * q) // angle opposé au plus grand côté
  const angles = Math.abs(cosMax) < 0.03 ? 'rectangle' : cosMax < 0 ? 'obtusangle' : 'acutangle'
  return [cotes, angles]
}

// Les ensembles qui contiennent un ensemble, du plus précis au plus large (racine comprise)
export function chaineDe(diagramme, id) {
  const { parId, rect } = geometrie(diagramme)
  return [...ancetres(diagramme, id)]
    .map((i) => parId.get(i))
    .filter((e) => !e.masque)
    .sort((x, y) => rect(x).w * rect(x).h - rect(y).w * rect(y).h)
}
