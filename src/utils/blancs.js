// =============================================================
//  Appli « Lis-moi » : retrouver ce que le lecteur de texte ne voit pas (Max, déc. 2026)
//  PaddleOCR ne lit que des lettres : les lignes à compléter « ________ », les pointillés
//  « .............. » et les cases à cocher « ☐ » disparaissent. On les cherche ici dans
//  l'image elle-même (traits fins horizontaux, rangées de points réguliers, petits carrés
//  vides), puis on les ajoute au résultat du lecteur comme des lignes de texte (ou dans
//  une ligne déjà lue), à leur place exacte. L'analyse de la page fait le reste.
//
//  Fonction pure (sans navigateur) : image = { gris: Uint8Array (luminance), largeur, hauteur }
//  dans le même repère que les positions des lignes lues.
// =============================================================

const mediane = (v) => {
  const s = v.filter((x) => Number.isFinite(x)).sort((a, b) => a - b)
  return s.length ? s[s.length >> 1] : 0
}
const RUN = /_{2,}|\.{3,}|…+/g

/** Luminance d'un ImageData (RGBA) → Uint8Array */
export function grisDepuisRGBA(data, largeur, hauteur) {
  const g = new Uint8Array(largeur * hauteur)
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8
  return g
}

// pixels sombres par rapport à leur voisinage (photo mal éclairée : seuil local)
function binariser(gris, W, H, r) {
  const I = new Uint32Array((W + 1) * (H + 1))
  for (let y = 0; y < H; y++) {
    let ligne = 0
    for (let x = 0; x < W; x++) {
      ligne += gris[y * W + x]
      I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + ligne
    }
  }
  const noir = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) {
    const y0 = Math.max(0, y - r)
    const y1 = Math.min(H, y + r + 1)
    for (let x = 0; x < W; x++) {
      const x0 = Math.max(0, x - r)
      const x1 = Math.min(W, x + r + 1)
      const somme = I[y1 * (W + 1) + x1] - I[y0 * (W + 1) + x1] - I[y1 * (W + 1) + x0] + I[y0 * (W + 1) + x0]
      const moy = somme / ((x1 - x0) * (y1 - y0))
      const g = gris[y * W + x]
      if (g < moy * 0.8 && moy - g > 14) noir[y * W + x] = 1
    }
  }
  return noir
}

// taches d'encre (8-connexité), mesurées dans le repère de la page redressée (u le long des lignes)
function taches(noir, gris, W, H, cos, sin, maxPixels) {
  const vu = new Uint8Array(W * H)
  const pile = new Int32Array(W * H)
  const res = []
  for (let depart = 0; depart < W * H; depart++) {
    if (!noir[depart] || vu[depart]) continue
    let n = 0
    let haut = 0
    pile[haut++] = depart
    vu[depart] = 1
    let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity, su = 0, sv = 0, sg = 0, gMin = 255
    while (haut) {
      const p = pile[--haut]
      const x = p % W
      const y = (p - x) / W
      n++
      sg += gris[p]
      if (gris[p] < gMin) gMin = gris[p]
      const u = x * cos + y * sin
      const v = -x * sin + y * cos
      su += u
      sv += v
      if (u < uMin) uMin = u
      if (u > uMax) uMax = u
      if (v < vMin) vMin = v
      if (v > vMax) vMax = v
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy
        if (yy < 0 || yy >= H) continue
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          if (xx < 0 || xx >= W) continue
          const q = yy * W + xx
          if (noir[q] && !vu[q]) {
            vu[q] = 1
            pile[haut++] = q
          }
        }
      }
    }
    if (n <= maxPixels) res.push({ n, uMin, uMax, vMin, vMax, uc: su / n, vc: sv / n, g: sg / n, gMin, long: uMax - uMin + 1, ep: vMax - vMin + 1 })
  }
  return res
}

/**
 * Ajoute au résultat de PaddleOCR les lignes à compléter, pointillés et cases à cocher.
 * @returns {{ largeur, hauteur, lignes, ajouts: number }}
 */
export function ajouterBlancs(image, ocr) {
  const lignes = (ocr?.lignes || []).filter((l) => l.poly?.length === 4)
  if (!image?.gris || lignes.length < 2) return { ...ocr, ajouts: 0 }
  const { gris, largeur: W, hauteur: H } = image

  // inclinaison et taille des lettres, d'après les lignes lues
  const geo = lignes.map((l) => {
    const [a, b, c, d] = l.poly
    return {
      angle: Math.atan2(b[1] - a[1] + (c[1] - d[1]), b[0] - a[0] + (c[0] - d[0])),
      long: Math.hypot(b[0] - a[0], b[1] - a[1]),
      h: Math.hypot(d[0] - a[0], d[1] - a[1]),
    }
  })
  const longues = geo.filter((g) => g.long > g.h * 4)
  const theta = mediane((longues.length >= 3 ? longues : geo).map((g) => g.angle))
  const h = mediane(geo.map((g) => g.h))
  if (!(h >= 6)) return { ...ocr, ajouts: 0 }
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const versU = (x, y) => x * cos + y * sin
  const versV = (x, y) => -x * sin + y * cos
  const versXY = (u, v) => [u * cos - v * sin, u * sin + v * cos]

  // lignes lues dans le repère redressé
  const lues = lignes.map((l, i) => {
    const us = l.poly.map(([x, y]) => versU(x, y))
    const vs = l.poly.map(([x, y]) => versV(x, y))
    return { i, l, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs), texte: l.texte }
  })

  const noir = binariser(gris, W, H, Math.max(8, Math.round(h * 1.5)))
  const encre = (u, v) => {
    const [x, y] = versXY(u, v)
    const xi = Math.round(x)
    const yi = Math.round(y)
    return xi >= 0 && yi >= 0 && xi < W && yi < H && noir[yi * W + xi] === 1
  }
  // part de la longueur [u0, u1] qui a de l'encre dans la bande [va, vb] (lettres au-dessus d'un soulignement…)
  const couverture = (u0, u1, va, vb) => {
    const pas = Math.max(1, h / 12)
    let avec = 0
    let tout = 0
    for (let u = u0; u <= u1; u += pas) {
      tout++
      for (let v = va; v <= vb; v += 1) {
        if (encre(u, v)) {
          avec++
          break
        }
      }
    }
    return tout ? avec / tout : 0
  }

  // même chose dans l'autre sens : part de la hauteur [v0, v1] encrée dans la bande [ua, ub]
  const couvertureV = (v0, v1, ua, ub) => {
    let avec = 0
    let tout = 0
    for (let v = v0; v <= v1; v += 1) {
      tout++
      for (let u = ua; u <= ub; u += 1) {
        if (encre(u, v)) {
          avec++
          break
        }
      }
    }
    return tout ? avec / tout : 0
  }

  const toutes = taches(noir, gris, W, H, cos, sin, Math.max(4000, h * h * 40))

  // a) traits : longs, fins, horizontaux (morceaux voisins recollés)
  const epMax = Math.max(3, h * 0.24)
  let traits = toutes
    .filter((t) => t.long >= h * 0.9 && t.n >= t.long * 0.6 && (t.ep <= epMax + t.long * 0.012 ? t.ep <= h * 0.4 : t.long >= h * 6 && t.n / t.long <= epMax && t.ep <= t.long * 0.1))
    .sort((a, b) => a.uMin - b.uMin)
  const recolles = []
  for (const t of traits) {
    const p = recolles.find((r) => Math.abs(r.vc - t.vc) < Math.max(2, h * 0.12) && t.uMin - r.uMax < h * 0.35 && t.uMin > r.uMin)
    if (p) Object.assign(p, { uMax: Math.max(p.uMax, t.uMax), vMin: Math.min(p.vMin, t.vMin), vMax: Math.max(p.vMax, t.vMax), g: (p.g * p.n + t.g * t.n) / (p.n + t.n), gMins: [...(p.gMins || [p.gMin]), t.gMin], n: p.n + t.n })
    else recolles.push({ ...t })
  }
  traits = recolles.map((t) => ({ ...t, gMin: mediane(t.gMins || [t.gMin]), long: t.uMax - t.uMin + 1, type: 'trait' })).filter((t) => t.long >= h * 1.5)

  // clarté du papier (autour des lignes lues) : une trouvaille doit être posée sur la feuille,
  // pas dans le fond de la photo (bois, tissu… dont le grain imite des pointillés)
  const clair = (u, v) => {
    const [x, y] = versXY(u, v)
    const xi = Math.min(W - 1, Math.max(0, Math.round(x)))
    const yi = Math.min(H - 1, Math.max(0, Math.round(y)))
    return gris[yi * W + xi]
  }
  const autour = (u0, u1, v0, v1) => {
    const v = []
    for (let k = 0; k <= 12; k++) for (const vv of [v0, v1]) v.push(clair(u0 + ((u1 - u0) * k) / 12, vv))
    return mediane(v)
  }
  const papier = mediane(lues.map((r) => autour(r.u0, r.u1, r.v0 - h * 0.3, r.v1 + h * 0.3)))
  const surPapier = (t) => autour(t.uMin, t.uMax, t.vMin - h * 0.4, t.vMax + h * 0.4) > papier * 0.72
  // noirceur de l'encre des lettres : un trait à compléter est imprimé comme le texte ; un filet
  // de bordure (pied de page, encadré) est souvent gris ou coloré, plus pâle
  const lettres = toutes.filter((t) => t.long >= h * 0.2 && t.long <= h * 1.2 && t.ep >= h * 0.3 && t.ep <= h * 1.2 && lues.some((r) => t.uc > r.u0 && t.uc < r.u1 && t.vc > r.v0 && t.vc < r.v1))
  const encreTexte = lettres.length >= 10 ? mediane(lettres.map((t) => t.gMin)) : papier * 0.2
  const contraste = (g) => (papier - g) / Math.max(1, papier - encreTexte)

  // b) pointillés : rangées régulières de petits points (au moins 7). Photo floue : des points
  //    voisins se touchent (petits tirets) — on regarde donc les blancs ENTRE les points.
  const petits = toutes
    .filter((t) => t.ep <= h * 0.3 && t.long <= h * 1.2 && t.n >= 2 && t.ep / t.long < 2.6 && t.n >= t.long * t.ep * 0.45 && (t.long / t.ep < 2.6 || t.ep <= h * 0.2))
    .sort((a, b) => a.uMin - b.uMin)
  const pris = new Set()
  const pointilles = []
  for (let i = 0; i < petits.length; i++) {
    if (pris.has(i)) continue
    const chaine = [i]
    let dernier = petits[i]
    for (let j = i + 1; j < petits.length; j++) {
      const t = petits[j]
      const blanc = t.uMin - dernier.uMax
      if (blanc > h * 0.5) {
        // trop loin pour ce point : les suivants (triés) le sont aussi… sauf s'ils sont sur une autre ligne
        if (blanc > h * 3) break
        continue
      }
      if (pris.has(j) || blanc < -1 || Math.abs(t.vc - dernier.vc) > Math.max(1.6, h * 0.1)) continue
      chaine.push(j)
      dernier = t
    }
    const pts = chaine.map((k) => petits[k])
    // des points (ronds), pas les morceaux d'un trait
    const ronds = pts.filter((p) => p.long / p.ep < 2).length
    if (chaine.length < 4 || ronds < pts.length * 0.5 || mediane(pts.map((p) => p.long / p.ep)) > 1.6) continue
    const blancs = pts.slice(1).map((p, k) => p.uMin - pts[k].uMax)
    const moyBlanc = blancs.reduce((s, e) => s + e, 0) / blancs.length
    const regulier = blancs.filter((e) => Math.abs(e - moyBlanc) < Math.max(2, moyBlanc * 0.6)).length >= blancs.length * 0.8
    const taille = mediane(pts.map((p) => p.ep))
    const memeTaille = pts.filter((p) => p.ep <= taille * 2 + 1 && p.ep >= taille / 2 - 1).length >= pts.length * 0.85
    const long = pts[pts.length - 1].uMax - pts[0].uMin
    // pas d'un point au suivant (sur les points restés seuls) : nombre de points de la rangée
    const centres = pts.slice(1).map((p, k) => p.uc - pts[k].uc).filter((e, k) => pts[k].long / pts[k].ep < 1.8 && pts[k + 1].long / pts[k + 1].ep < 1.8)
    const pasPoints = mediane(centres) || taille * 2.5
    const nPoints = Math.round(long / pasPoints) + 1
    if (nPoints < 7) continue
    // points bien noirs (comme l'encre du texte), pas du grain de papier ou de reflet
    const sombres = contraste(mediane(pts.map((p) => p.gMin))) > 0.3
    // des points, pas les petites lettres d'un en-tête : petits par rapport aux lettres de leur rangée
    const vc = mediane(pts.map((p) => p.vc))
    const hRangee = mediane(lues.filter((r) => vc >= r.v0 - h * 0.15 && vc <= r.v1 + h * 0.3).map((r) => r.v1 - r.v0)) || h
    if (taille > Math.max(3.5, hRangee * 0.16) || taille < hRangee * 0.05 || pasPoints > h * 0.4) continue
    if (!regulier || !memeTaille || !sombres || long < h * 1.5) continue
    chaine.forEach((k) => pris.add(k))
    pointilles.push({
      type: 'points',
      uMin: pts[0].uMin,
      uMax: pts[pts.length - 1].uMax,
      vMin: Math.min(...pts.map((p) => p.vMin)),
      vMax: Math.max(...pts.map((p) => p.vMax)),
      vc: mediane(pts.map((p) => p.vc)),
      long,
      nPoints,
    })
  }

  // c) cases à cocher : petits carrés vides (coins encrés, milieu vide)
  const cases = toutes
    .filter((t) => t.long >= h * 0.4 && t.long <= h * 1.15 && t.ep >= h * 0.4 && t.ep <= h * 1.15 && t.long / t.ep > 0.75 && t.long / t.ep < 1.33)
    .filter((t) => {
      const m = Math.max(1, Math.min(t.long, t.ep) * 0.16)
      const coin = (u, v) => {
        for (let du = 0; du <= m; du++) for (let dv = 0; dv <= m; dv++) if (encre(u + (u > t.uc ? -du : du), v + (v > t.vc ? -dv : dv))) return true
        return false
      }
      const coins = coin(t.uMin, t.vMin) && coin(t.uMax, t.vMin) && coin(t.uMax, t.vMax) && coin(t.uMin, t.vMax)
      if (!coins) return false
      // milieu vide
      for (let u = t.uMin + t.long * 0.25; u <= t.uMax - t.long * 0.25; u += 1) for (let v = t.vMin + t.ep * 0.25; v <= t.vMax - t.ep * 0.25; v += 1) if (encre(u, v)) return false
      // bords pleins (pas un « o ») : le haut et le bas du contour sont encrés d'un bout à l'autre
      const bande = Math.max(2, Math.min(t.ep, t.long) * 0.22)
      const cotes = [
        couverture(t.uMin + 1, t.uMax - 1, t.vMin - 1, t.vMin + bande),
        couverture(t.uMin + 1, t.uMax - 1, t.vMax - bande, t.vMax + 1),
        couvertureV(t.vMin + 1, t.vMax - 1, t.uMin - 1, t.uMin + bande),
        couvertureV(t.vMin + 1, t.vMax - 1, t.uMax - bande, t.uMax + 1),
      ]
      if (!cotes.every((c) => c > 0.75)) return false
      // une case est un « mot » à elle seule : de la place à gauche et à droite (pas une lettre)
      const marge = Math.max(3, h * 0.18)
      return couvertureV(t.vMin + 1, t.vMax - 1, t.uMin - marge, t.uMin - 2) < 0.1 && couvertureV(t.vMin + 1, t.vMax - 1, t.uMax + 2, t.uMax + marge) < 0.1
    })
    .map((t) => ({ ...t, type: 'case' }))

  const ajouts = []

  // d) puces dessinées que le moteur ne lit pas (« ◦ », « ▪ », « ■ ») : une petite tache seule,
  //    juste à gauche du début d'une ligne, à mi-hauteur des lettres
  const puces = new Map() // i → true (ligne qui commence par une puce dessinée)
  for (const r of lues) {
    if (/^\s*(?:[•●▪◦■□➢►▶✓✔·*☐-]|[-–—]|\d{1,2}[.)]|[a-z]\))/u.test(r.texte)) continue
    const hl = r.v1 - r.v0
    // (la puce peut être dans la boîte du moteur, qui ne l'a pas écrite : alors le texte lu ne
    //  doit pas commencer par un mot d'une lettre — « a », « à », « y » —, qu'on prendrait pour elle)
    const motUneLettre = /^\s*\p{L}(?:\s|$)/u.test(r.texte)
    if (!/^\s*[\p{L}\p{N}]/u.test(r.texte)) continue
    const candidates = toutes.filter(
      (t) =>
        (t.uMax < r.u0 + h * 0.15 || (!motUneLettre && t.uMin < r.u0 + h * 0.5 && t.uMax < r.u0 + h * 0.9 && t.uMin > r.u0 - h * 1.6)) &&
        r.u0 - t.uMax < h * 1.6 &&
        t.long >= h * 0.12 && t.long <= h * 0.55 && t.ep >= h * 0.12 && t.ep <= h * 0.55 &&
        t.long / t.ep > 0.6 && t.long / t.ep < 1.6 &&
        t.vc > r.v0 + hl * 0.3 && t.vc < r.v1 - hl * 0.2
    )
    if (candidates.length !== 1) continue
    const p = candidates[0]
    // rien d'autre entre la puce et le texte, ni juste avant elle (pas la fin d'une autre colonne)
    if (p.uMax + 1 < r.u0 && couverture(p.uMax + 1.5, r.u0 - 1, r.v0 + hl * 0.15, r.v1 - hl * 0.15) > 0.05) continue
    // une puce est suivie d'un blanc (une lettre « o » est collée à la suivante)
    if (couverture(p.uMax + 1.5, p.uMax + Math.max(2, h * 0.18), r.v0 + hl * 0.1, r.v1 - hl * 0.1) > 0.05) continue
    if (couverture(p.uMin - h * 1.2, p.uMin - 1.5, r.v0 + hl * 0.15, r.v1 - hl * 0.15) > 0.05) continue
    // et pas un point d'une rangée de pointillés
    if (pointilles.some((q) => p.uc >= q.uMin - 1 && p.uc <= q.uMax + 1 && Math.abs(p.vc - q.vc) < h * 0.3)) continue
    puces.set(r.i, true)
  }
  // seulement dans une liste : une ligne voisine (juste au-dessus ou au-dessous, même retrait)
  // commence par une puce, lue ou dessinée — sinon c'est une tache, un guillemet, un numéro…
  const LISTE = /^\s*(?:[•●▪◦■□➢►▶✓✔·*。]|[-–—]\s*\p{L})/u
  for (const [i] of [...puces]) {
    const r = lues[i]
    const hl = r.v1 - r.v0
    const voisines = lues.filter((o) => o !== r && Math.abs(o.u0 - r.u0) < h * 1.2 && Math.abs((o.v0 + o.v1) / 2 - (r.v0 + r.v1) / 2) < hl * 2.2 && Math.abs((o.v0 + o.v1) / 2 - (r.v0 + r.v1) / 2) > hl * 0.5)
    if (!voisines.some((o) => LISTE.test(o.texte) || puces.has(o.i))) puces.delete(i)
  }

  // ---------- placer chaque trouvaille par rapport aux lignes lues ----------
  for (const [i] of puces) Object.assign(lues[i], { texte: '• ' + lues[i].texte.trimStart(), change: true })
  const trouvailles = [...traits, ...pointilles, ...cases].sort((a, b) => a.vc - b.vc || a.uMin - b.uMin)
  for (const t of trouvailles) {
    if (globalThis.DEBUG_BLANCS) console.log(t.type, Math.round(t.uMin), Math.round(t.vc), 'long', (t.long / h).toFixed(1), 'papier?', surPapier(t), 'contraste', contraste(t.gMin).toFixed(2), 'dessus', couverture(t.uMin + h * 0.1, t.uMax - h * 0.1, t.vMin - h * 0.95, t.vMin - h * 0.25).toFixed(2), 'dessous', couverture(t.uMin + h * 0.1, t.uMax - h * 0.1, t.vMax + h * 0.12, t.vMax + h * 0.5).toFixed(2))
    if (!surPapier(t)) continue
    if (t.type === 'trait' && contraste(t.gMin) < 0.45) continue
    // même rangée qu'une ligne lue ?
    // (un trait à compléter est posé sur la ligne d'écriture : dans le bas de la ligne de texte ;
    //  trait courbé, page de livre : sa hauteur moyenne)
    const rangee = lues.filter((r) => t.vc >= r.v0 + (r.v1 - r.v0) * (t.type === 'case' ? 0.1 : 0.3) && t.vc <= r.v1 + h * 0.3)
    // dans une ligne lue (lettres ou pointillés déjà là)
    const dedans = rangee.find((r) => (t.uMin + t.uMax) / 2 > r.u0 + h * 0.2 && (t.uMin + t.uMax) / 2 < r.u1 - h * 0.2)
    if (t.type !== 'case') {
      // soulignement d'un mot ou d'un titre : des lettres juste au-dessus, sur presque toute la longueur
      const dessus = couverture(t.uMin + h * 0.1, t.uMax - h * 0.1, t.vMin - h * 0.95, t.vMin - h * 0.25)
      if (dessus > 0.15) continue
      const seul = !rangee.some((r) => r.u1 > t.uMin - h * 8 && r.u0 < t.uMax + h * 8)
      if (seul) {
        // ligne à compléter isolée (réponse) : assez longue, et pas un filet de séparation
        // (sous un en-tête, au-dessus d'un pied de page, bordure d'un titre) : du blanc au-dessus et en dessous
        if (t.long < h * 3) continue
        // au-dessus de tout le texte : bord de la feuille ou filet d'en-tête, jamais une réponse
        if (!lues.some((r) => r.v1 <= t.vc)) continue
        // bord d'un encadré : aux deux bouts, l'encre continue vers le bas (ou vers le haut)
        const cote = (u, va, vb) => couvertureV(va, vb, u - h * 0.3, u + h * 0.3) > 0.4
        const bas = cote(t.uMin, t.vMax + h * 0.2, t.vMax + h * 1.2) && cote(t.uMax, t.vMax + h * 0.2, t.vMax + h * 1.2)
        const haut = cote(t.uMin, t.vMin - h * 1.2, t.vMin - h * 0.2) && cote(t.uMax, t.vMin - h * 1.2, t.vMin - h * 0.2)
        if (bas || haut) continue
        if (couverture(t.uMin + h * 0.1, t.uMax - h * 0.1, t.vMax + h * 0.12, t.vMax + h * 0.5) > 0.1) continue
        const recouvre = lues.filter((r) => r.u1 > t.uMin && r.u0 < t.uMax)
        const dessusProche = recouvre.filter((r) => r.v1 <= t.vc).sort((a, b) => b.v1 - a.v1)[0]
        const dessousProche = recouvre.filter((r) => r.v0 >= t.vc).sort((a, b) => a.v0 - b.v0)[0]
        if (dessusProche && t.vMin - dessusProche.v1 < h * 0.35) continue
        // filet sous un titre (lettres plus grandes juste au-dessus)
        if (lues.some((r) => r.v1 - r.v0 > h * 1.25 && r.v1 <= t.vc && t.vMin - r.v1 < h * 1.2 && r.u1 > t.uMin - h * 3 && r.u0 < t.uMax + h * 3)) continue
        if (dessousProche && dessousProche.v0 - t.vMax < h * 0.6) continue
      }
    }
    // (longueur à l'écran ≈ celle de la feuille : « _ » et « . » des polices de l'appli sont un peu
    //  plus larges que ceux des fiches imprimées ; « Comme la feuille » ajuste la taille de chaque ligne)
    const motif = t.type === 'case' ? '☐' : t.type === 'trait' ? '_'.repeat(Math.max(3, Math.min(60, Math.round(t.long / (h * 0.5))))) : '.'.repeat(Math.max(4, Math.min(140, Math.round(t.nPoints * 0.8))))
    if (dedans) {
      const texte = dedans.texte
      // déjà lu par le moteur (« Classe :........ ») : on garde, en mettant la bonne longueur
      const runs = [...texte.matchAll(RUN)]
      const deja = t.type !== 'case' && runs.length && runs.some((m) => (m[0][0] === '_') === (t.type === 'trait'))
      if (deja) {
        if (runs.length === 1) Object.assign(dedans, { texte: texte.replace(RUN, ' ' + motif + ' ').replace(/\s+/g, ' ').trim(), change: true })
        continue
      }
      if (t.type === 'case' && /[☐□]/.test(dedans.l.texte)) continue
      // pointillés au milieu d'une ligne lue : seulement s'ils sont nets et assez longs
      if (t.type === 'points' && t.long < h * 2.5) continue
      // … et s'il y a la place : si les lettres lues remplissent déjà toute la ligne, ce ne sont que les
      // miettes d'un texte pâle (en-tête gris, photo prise le soir)
      if (t.type === 'points') {
        const chasse = (r, moins = 0) => (r.u1 - r.u0 - moins) / Math.max(1, r.l.texte.length) / (r.v1 - r.v0)
        if (chasse(dedans, t.long) < mediane(lues.filter((r) => r.l.texte.length >= 8).map((r) => chasse(r))) * 0.72) continue
      }
      // à la position proportionnelle dans le texte, au début du mot le plus proche
      const f = ((t.uMin + t.uMax) / 2 - dedans.u0) / Math.max(1, dedans.u1 - dedans.u0)
      let k = Math.round(f * texte.length)
      const espaces = [...texte.matchAll(/\s+/g)].map((m) => m.index)
      if (espaces.length) k = espaces.reduce((best, e) => (Math.abs(e - k) < Math.abs(best - k) ? e : best), espaces[0])
      else k = f < 0.5 ? 0 : texte.length
      Object.assign(dedans, { texte: (texte.slice(0, k).trimEnd() + ' ' + motif + ' ' + texte.slice(k).trimStart()).trim(), change: true })
      continue
    }
    // un bout de pointillés déjà lu au bord d'une ligne (« des .. », « Prénom :. ») : le nôtre le remplace
    for (const r of rangee) {
      if (t.uMin < r.u1 + h * 0.5 && t.uMax > r.u1 - h * 0.2) {
        const sans = r.texte.replace(/\s*(?:_{2,}|\.{2,}|…+)\s*$/, '').replace(/(:)\s*[._]$/, '$1')
        if (sans !== r.texte && sans.trim()) Object.assign(r, { texte: sans, change: true })
      }
      if (t.uMax > r.u0 - h * 0.5 && t.uMin < r.u0 + h * 0.2) {
        const sans = r.texte.replace(/^\s*(?:_{2,}|\.{2,}|…+)\s*/, '')
        if (sans !== r.texte && sans.trim()) Object.assign(r, { texte: sans, change: true })
      }
    }
    // collé à une ligne lue de la même rangée (avant ou après) : il en fait partie
    const ecart = h * 1.3
    // (la boîte du moteur peut déborder sur le début du trait ou des pointillés)
    const aGauche = (loin) => rangee.filter((r) => !r.supprime && r.u0 < t.uMin && r.u1 < t.uMax - h * 0.3 && t.uMin - r.u1 < loin).sort((a, b) => b.u1 - a.u1)[0]
    const droite = rangee.filter((r) => !r.supprime && r.u1 > t.uMax && r.u0 > t.uMin + h * 0.3 && r.u0 - t.uMax < ecart).sort((a, b) => a.u0 - b.u0)[0]
    // (trait pâli par le flou : on n'en voit parfois qu'une partie, le texte de gauche est plus loin)
    const gauche = aGauche(ecart) || (droite && aGauche(h * 3.2))
    if (gauche) {
      // « des. ........ » : le premier point des pointillés lu comme un point final
      let avant = gauche.texte.trimEnd()
      if (t.type === 'points' && t.uMin - gauche.u1 < h * 0.4) avant = avant.replace(/(\p{L})\.$/u, '$1')
      Object.assign(gauche, { texte: avant + ' ' + motif, u1: Math.max(gauche.u1, t.uMax), change: true, etendu: true })
      // « Tu ______ (finir) ton travail » : les deux morceaux et le trait font une seule ligne
      if (droite && droite !== gauche) {
        Object.assign(gauche, { texte: gauche.texte + ' ' + droite.texte.trimStart(), u1: Math.max(gauche.u1, droite.u1) })
        droite.supprime = true
        gauche.absorbe = [...(gauche.absorbe || []), droite]
      }
      continue
    }
    if (droite) {
      Object.assign(droite, { texte: motif + ' ' + droite.texte.trimStart(), u0: Math.min(droite.u0, t.uMin), change: true, etendu: true })
      continue
    }
    // sinon une « ligne » à part : à la hauteur des lignes de sa rangée, ou posée sur le trait
    const voisine = rangee[0]
    const [v0, v1] = voisine ? [voisine.v0, voisine.v1] : t.type === 'case' ? [t.vMin - h * 0.15, t.vMax + h * 0.15] : [t.vc - h * 0.8, t.vc + h * 0.2]
    let u0 = t.uMin
    let u1 = t.uMax
    for (const r of rangee) {
      if (r.u1 > u0 && r.u1 < u1 && r.u0 < u0) u0 = r.u1 + 1
      if (r.u0 < u1 && r.u0 > u0 && r.u1 > u1) u1 = r.u0 - 1
    }
    if (u1 - u0 < h * 0.8) continue
    ajouts.push({ texte: motif, score: 0.99, blanc: t.type, poly: [versXY(u0, v0), versXY(u1, v0), versXY(u1, v1), versXY(u0, v1)] })
  }

  // ligne rallongée : on prolonge ses bords haut et bas dans SA direction (page courbée, perspective)
  const rallonger = (r) => {
    const [a, b, c, d] = r.l.poly
    const ua = versU(...a)
    const ub = versU(...b)
    const ud = versU(...d)
    const uc = versU(...c)
    const sur = (p, q, up, uq, u) => {
      const k = Math.abs(uq - up) < 1e-6 ? 0 : (u - up) / (uq - up)
      return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
    }
    const u0 = Math.min(r.u0, ua, ud)
    const u1 = Math.max(r.u1, ub, uc)
    const debut = [sur(a, b, ua, ub, u0), sur(d, c, ud, uc, u0)]
    // morceau de droite recollé : la fin de la ligne est la sienne
    // (prolongé dans la direction de ce morceau s'il y a encore un trait après lui)
    const der = r.absorbe?.[r.absorbe.length - 1]
    let fin = [sur(a, b, ua, ub, u1), sur(d, c, ud, uc, u1)]
    if (der) {
      const [da, db, dc, dd] = der.l.poly
      fin = [sur(da, db, versU(...da), versU(...db), Math.max(u1, versU(...db))), sur(dd, dc, versU(...dd), versU(...dc), Math.max(u1, versU(...dc)))]
    }
    return [debut[0], fin[0], fin[1], debut[1]]
  }
  const parLigne = new Map(lues.map((r) => [r.l, r]))
  let changees = 0
  const finales = (ocr.lignes || []).filter((l) => !parLigne.get(l)?.supprime).map((l) => {
    const r = parLigne.get(l)
    if (!r?.change) return l
    changees++
    return { ...l, texte: r.texte, ...(r.etendu ? { poly: rallonger(r) } : {}) }
  })
  return { ...ocr, lignes: [...finales, ...ajouts], ajouts: ajouts.length + changees }
}
