// =============================================================
//  Appli « Lis-moi » : lecture d'une photo de page (calculs purs, sans navigateur)
//  Modèles PP-OCRv6 (détection des lignes + lecture des lettres), pilotés ici
//  directement pour les VRAIES photos d'élèves (Max, déc. 2026) :
//   1. repère les lignes en suivant leur COURBE (page de livre bombée) : un simple
//      rectangle contiendrait surtout du vide et la ligne serait perdue ;
//   2. trouve le sens de la photo (couchée, à l'envers) en lisant quelques lignes ;
//   3. aplatit la page (inclinaison, perspective, courbure) puis la relit bien droite,
//      à la bonne taille (petites lettres agrandies, grosses lettres réduites) ;
//   4. donne pour chaque lettre sa certitude et les autres lectures possibles
//      (corrigerLecture.js s'en sert avec le dictionnaire français).
//  Appelé par ocrWorker.js (en arrière-plan). Les sessions ONNX sont données en
//  paramètre : { detecter(Float32Array, H, L), lire(Float32Array, n, H, L) }.
//  Image = { d: Uint8ClampedArray RGBA, l, h }.
// =============================================================

const mediane = (v) => {
  const s = [...v].sort((a, b) => a - b)
  return s.length ? s[s.length >> 1] : 0
}
const borner = (v, a, b) => (v < a ? a : v > b ? b : v)

// ---------- Images ----------
// lecture d'un pixel (interpolé) dans une image RGBA ; hors de l'image : le bord
function pixel(img, x, y, sortie) {
  const { d, l, h } = img
  x = borner(x, 0, l - 1.001)
  y = borner(y, 0, h - 1.001)
  const x0 = x | 0
  const y0 = y | 0
  const fx = x - x0
  const fy = y - y0
  const i = (y0 * l + x0) * 4
  const w = l * 4
  const a = (1 - fx) * (1 - fy)
  const b = fx * (1 - fy)
  const c = (1 - fx) * fy
  const e = fx * fy
  sortie[0] += d[i] * a + d[i + 4] * b + d[i + w] * c + d[i + w + 4] * e
  sortie[1] += d[i + 1] * a + d[i + 5] * b + d[i + w + 1] * c + d[i + w + 5] * e
  sortie[2] += d[i + 2] * a + d[i + 6] * b + d[i + w + 2] * c + d[i + w + 6] * e
}

export function tourner(img, sens) {
  const s = ((sens % 4) + 4) % 4
  if (!s) return img
  const { d, l, h } = img
  const src = new Uint32Array(d.buffer, d.byteOffset, l * h)
  const L = s === 2 ? l : h
  const H = s === 2 ? h : l
  const dst = new Uint32Array(L * H)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < l; x++) {
      const k = s === 1 ? x * L + (h - 1 - y) : s === 2 ? (h - 1 - y) * L + (l - 1 - x) : (l - 1 - x) * L + y
      dst[k] = src[y * l + x]
    }
  return { d: new Uint8ClampedArray(dst.buffer), l: L, h: H }
}

// ---------- 1. Détection ----------
const MOY = [0.485, 0.456, 0.406]
const ECART = [0.229, 0.224, 0.225]
// image réduite (moyenne des pixels) ou agrandie, normalisée comme à l'entraînement (canaux B, V, R)
function entreeDetection(img, cote) {
  const e = cote / Math.max(img.l, img.h)
  const L = Math.max(32, Math.round((img.l * e) / 32) * 32)
  const H = Math.max(32, Math.round((img.h * e) / 32) * 32)
  const ex = img.l / L
  const ey = img.h / H
  const n = Math.max(1, Math.min(4, Math.round(Math.max(ex, ey))))
  const t = new Float32Array(3 * H * L)
  const p = [0, 0, 0]
  const plan = H * L
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      p[0] = p[1] = p[2] = 0
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) pixel(img, (x + (i + 0.5) / n) * ex - 0.5, (y + (j + 0.5) / n) * ey - 0.5, p)
      const k = y * L + x
      const q = 1 / (n * n * 255)
      t[k] = (p[2] * q - MOY[0]) / ECART[0]
      t[plan + k] = (p[1] * q - MOY[1]) / ECART[1]
      t[2 * plan + k] = (p[0] * q - MOY[2]) / ECART[2]
    }
  return { t, L, H, ex, ey }
}

// moindres carrés : y ≈ c0 + c1·u + c2·u² + … (u entre -1 et 1)
function ajuster(us, vs, poids, deg) {
  const n = deg + 1
  const A = Array.from({ length: n }, () => new Float64Array(n + 1))
  for (let k = 0; k < us.length; k++) {
    const pu = [1]
    for (let i = 1; i < n; i++) pu.push(pu[i - 1] * us[k])
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) A[i][j] += poids[k] * pu[i] * pu[j]
      A[i][n] += poids[k] * pu[i] * vs[k]
    }
  }
  return resoudre(A)
}
function resoudre(A) {
  const n = A.length
  for (let i = 0; i < n; i++) {
    A[i][i] += 1e-9
    let p = i
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r
    ;[A[i], A[p]] = [A[p], A[i]]
    for (let r = 0; r < n; r++) {
      if (r === i || !A[i][i]) continue
      const f = A[r][i] / A[i][i]
      for (let k = i; k <= n; k++) A[r][k] -= f * A[i][k]
    }
  }
  return A.map((l, i) => (A[i][i] ? l[n] / l[i] : 0))
}
const valeur = (c, u) => c.reduceRight((s, x) => s * u + x, 0)

// Taches de la carte de probabilité → lignes de texte, chacune avec sa courbe.
// ligne : { vertical, a0, a1 (étendue le long), c (coefficients), h (hauteur), score, aire }
// (le long = x ; pour une ligne verticale, le long = y)
export function lignesDeCarte(P, L, H, { seuil = 0.25, seuilTache = 0.5, deborde = 1.6 } = {}) {
  const vu = new Uint8Array(L * H)
  const pile = new Int32Array(L * H)
  const lignes = []
  for (let s0 = 0; s0 < L * H; s0++) {
    if (vu[s0] || P[s0] <= seuil) continue
    let haut = 0
    const pts = []
    let somme = 0
    let x0 = L
    let x1 = 0
    let y0 = H
    let y1 = 0
    pile[haut++] = s0
    vu[s0] = 1
    while (haut) {
      const p = pile[--haut]
      const x = p % L
      const y = (p - x) / L
      pts.push(p)
      somme += P[p]
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx
          const yy = y + dy
          if (xx < 0 || yy < 0 || xx >= L || yy >= H) continue
          const q = yy * L + xx
          if (!vu[q] && P[q] > seuil) {
            vu[q] = 1
            pile[haut++] = q
          }
        }
    }
    const n = pts.length
    const score = somme / n
    if (n < 12 || score < seuilTache) continue
    const l = x1 - x0 + 1
    const h = y1 - y0 + 1
    if (Math.min(l, h) < 3) continue
    const vertical = h > l * 1.5
    const a0 = vertical ? y0 : x0
    const a1 = vertical ? y1 : x1
    const long = a1 - a0 + 1
    // milieu et épaisseur de la tache, colonne par colonne
    const min = new Float32Array(long).fill(1e9)
    const max = new Float32Array(long).fill(-1)
    for (const p of pts) {
      const x = p % L
      const y = (p - x) / L
      const a = (vertical ? y : x) - a0
      const b = vertical ? x : y
      if (b < min[a]) min[a] = b
      if (b > max[a]) max[a] = b
    }
    const ep = []
    for (let i = 0; i < long; i++) if (max[i] >= 0) ep.push(max[i] - min[i] + 1)
    const hm = mediane(ep)
    const us = []
    const vs = []
    const poids = []
    for (let i = 0; i < long; i++) {
      if (max[i] < 0) continue
      const e = max[i] - min[i] + 1
      us.push(long > 1 ? (2 * i) / (long - 1) - 1 : 0)
      vs.push((max[i] + min[i]) / 2 + 0.5)
      // colonnes au bout arrondi de la tache, ou collées à la ligne voisine : peu fiables
      poids.push(e < hm * 0.6 || e > hm * 1.5 ? 0.05 : 1)
    }
    const r = long / hm
    const c = ajuster(us, vs, poids, r > 14 ? 3 : r > 7 ? 2 : r > 2.5 ? 1 : 0)
    // la carte ne montre que le cœur de la ligne : on lui rend sa vraie hauteur
    const d = (deborde * hm * long) / (2 * (hm + long))
    lignes.push({ vertical, a0: a0 - d, a1: a1 + 1 + d, m0: a0, m1: a1, c, h: hm + 2 * d, score, aire: n })
  }
  return lignes
}

// même ligne, dans le repère de l'image d'origine (la carte est réduite)
function centre(l, a) {
  const u = l.m1 > l.m0 ? (2 * (borner(a, l.m0, l.m1) - l.m0)) / (l.m1 - l.m0) - 1 : 0
  let v = valeur(l.c, u)
  // au-delà des bouts : tout droit, dans la direction de la ligne
  if (l.m1 > l.m0 && (a < l.m0 || a > l.m1)) {
    const du = 0.05
    const b = a < l.m0 ? -1 : 1
    const pente = ((valeur(l.c, b) - valeur(l.c, b - b * du)) / (b * du)) * (2 / (l.m1 - l.m0))
    v += pente * (a - (a < l.m0 ? l.m0 : l.m1))
  }
  return v
}

// points du milieu de la ligne (repère de la photo), de gauche à droite
function courbe(l, ex, ey, n = 24) {
  const pts = []
  for (let i = 0; i <= n; i++) {
    const a = l.a0 + ((l.a1 - l.a0) * i) / n
    const c = centre(l, a)
    pts.push(l.vertical ? [c * ex, a * ey] : [a * ex, c * ey])
  }
  return pts
}

async function detecter(moteur, img, cote) {
  const { t, L, H, ex, ey } = entreeDetection(img, cote)
  const P = await moteur.detecter(t, H, L)
  return lignesDeCarte(P, L, H).map((l) => ({
    vertical: l.vertical,
    pts: courbe(l, ex, ey),
    h: l.h * (l.vertical ? ex : ey),
    score: l.score,
  }))
}
const longueur = (pts) => {
  let s = 0
  for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return s
}

// ---------- 1 bis. Lignes mal découpées (page déjà bien droite) ----------
const x0De = (l) => l.pts[0][0]
const x1De = (l) => l.pts[l.pts.length - 1][0]
const yEn = (l, x) => {
  const p = l.pts
  let i = 1
  while (i < p.length - 1 && p[i][0] < x) i++
  const f = borner((x - p[i - 1][0]) / (p[i][0] - p[i - 1][0] || 1), 0, 1)
  return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f
}
const morceau = (l, xa, xb, n = 24) => ({ ...l, pts: Array.from({ length: n + 1 }, (_, i) => xa + ((xb - xa) * i) / n).map((x) => [x, yEn(l, x)]) })
/**
 *  - un chiffre seul (« 5 » dans la marge) n'est pas une ligne verticale ;
 *  - deux colonnes proches lues comme une seule ligne : on coupe à la gouttière, là où les
 *    lignes voisines s'arrêtent et recommencent, si l'image y est vraiment vide (un chapeau ou un
 *    titre qui court au-dessus des deux colonnes reste entier) : vide(ligne, xa, xb) ;
 *  - une ligne justifiée aux grands espaces, trouvée en deux morceaux : on la recolle AVANT de
 *    la lire (un « : » isolé dans l'espace n'est alors pas perdu).
 */
export function reprendreDecoupage(lignes, vide = () => true) {
  const horizontales = lignes.filter((l) => !l.vertical)
  if (horizontales.length < 3) return lignes
  const hm = mediane(horizontales.map((l) => l.h))
  let liste = lignes.map((l) => {
    const long = l.vertical ? longueur(l.pts) : 0
    if (!l.vertical || long > hm * 1.7) return l
    const [x, y] = l.pts[l.pts.length >> 1]
    return { ...l, vertical: false, h: long, pts: [-1, -0.5, 0, 0.5, 1].map((k) => [x + (k * l.h) / 2, y]) }
  })
  // gouttières
  liste = liste.flatMap((l) => {
    if (l.vertical || x1De(l) - x0De(l) < l.h * 12) return [l]
    const y = yEn(l, (x0De(l) + x1De(l)) / 2)
    const pres = liste.filter((v) => v !== l && !v.vertical && Math.abs(yEn(v, (x0De(v) + x1De(v)) / 2) - y) < l.h * 7 && v.h < l.h * 1.5)
    let mieux = null
    for (const v of pres) {
      const xb = x0De(v)
      if (xb < x0De(l) + l.h * 4 || xb > x1De(l) - l.h * 4) continue
      const debuts = pres.filter((w) => Math.abs(x0De(w) - xb) < l.h * 0.5)
      const fins = pres.map(x1De).filter((x) => x < xb + l.h * 0.2 && x > xb - l.h * 3)
      if (debuts.length < 2 || fins.length < 2) continue
      const xa = Math.max(...fins)
      const traverse = pres.some((w) => x0De(w) < xa - l.h && x1De(w) > xb + l.h)
      if (!traverse && (!mieux || debuts.length > mieux.n) && vide(l, Math.min(xa, xb), Math.max(xa, xb))) mieux = { xa, xb, n: debuts.length }
    }
    return mieux ? [morceau(l, x0De(l), Math.min(mieux.xa, mieux.xb)), morceau(l, mieux.xb, x1De(l))] : [l]
  })
  // morceaux d'une même ligne
  for (let encore = true; encore; ) {
    encore = false
    for (const a of liste) {
      if (a.vertical) continue
      const suite = liste.filter((b) => b !== a && !b.vertical && x0De(b) > x0De(a) && x1De(b) > x1De(a) && Math.abs(yEn(a, x1De(a)) - yEn(b, x0De(b))) < Math.min(a.h, b.h) * 0.3)
      const b = suite.sort((p, q) => x0De(p) - x0De(q))[0]
      if (!b) continue
      const h = Math.min(a.h, b.h)
      const trou = x0De(b) - x1De(a)
      if (trou > h * 1.8 || trou < -h * 0.7 || Math.max(a.h, b.h) > h * 1.3) continue
      // une autre ligne commence au même endroit : c'est une colonne
      if (liste.some((c) => c !== b && c !== a && !c.vertical && Math.abs(x0De(c) - x0De(b)) < h * 0.6)) continue
      // l'espace n'est « grand » que dans un texte justifié : une autre ligne passe par-dessus
      const m = (x1De(a) + x0De(b)) / 2
      if (!liste.some((c) => c !== a && c !== b && !c.vertical && x0De(c) < m - h * 2 && x1De(c) > m + h * 2 && Math.abs(yEn(c, m) - yEn(a, x1De(a))) < h * 4)) continue
      const fin = Math.min(x1De(a), x0De(b))
      const debut = Math.max(x1De(a), x0De(b))
      const pts = [...a.pts.filter((p) => p[0] <= fin), ...b.pts.filter((p) => p[0] >= debut)]
      liste = liste.filter((c) => c !== a && c !== b)
      liste.push({ ...a, pts, h: Math.max(a.h, b.h), score: Math.min(a.score, b.score) })
      encore = true
      break
    }
  }
  return liste.sort((a, b) => a.pts[0][1] - b.pts[0][1])
}

// pas de lettres entre xa et xb sur cette ligne : presque aucun contraste, comparé à toute la ligne
const videDans = (img) => (l, xa, xb) => {
  const contraste = (de, a) => {
    const v = []
    const p = [0, 0, 0]
    for (let x = de; x <= a; x += Math.max(1, l.h / 24)) {
      const y = yEn(l, x)
      for (let k = -8; k <= 8; k++) {
        p[0] = p[1] = p[2] = 0
        pixel(img, x, y + (k / 8) * l.h * 0.32, p)
        v.push(p[0] + p[1] + p[2])
      }
    }
    v.sort((m, n) => m - n)
    return v[Math.floor(v.length * 0.98)] - v[Math.floor(v.length * 0.02)]
  }
  return contraste(xa, xb) < contraste(x0De(l), x1De(l)) * 0.4
}

// ---------- 2. Bandelette : la ligne redressée le long de sa courbe, haute de 48 pixels ----------
const HAUTEUR = 48
function bandelette(img, ligne, { inverse = false } = {}) {
  const pts = inverse ? [...ligne.pts].reverse() : ligne.pts
  const long = longueur(pts)
  const L = Math.max(16, Math.min(3200, Math.ceil((long * HAUTEUR) / ligne.h)))
  const t = new Uint8Array(3 * HAUTEUR * L)
  // plus d'un pixel de photo par pixel de bandelette : on fait la moyenne (pas de crénelage)
  const k = Math.max(1, Math.min(4, Math.round(ligne.h / HAUTEUR)))
  const p = [0, 0, 0]
  let seg = 1
  let avant = 0
  let ls = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1])
  const plan = HAUTEUR * L
  for (let x = 0; x < L; x++) {
    const s = ((x + 0.5) / L) * long
    while (seg < pts.length - 1 && s > avant + ls) {
      avant += ls
      seg++
      ls = Math.hypot(pts[seg][0] - pts[seg - 1][0], pts[seg][1] - pts[seg - 1][1])
    }
    const [ax, ay] = pts[seg - 1]
    const [bx, by] = pts[seg]
    const f = ls ? (s - avant) / ls : 0
    const cx = ax + (bx - ax) * f
    const cy = ay + (by - ay) * f
    const tx = ls ? (bx - ax) / ls : 1
    const ty = ls ? (by - ay) / ls : 0
    const pas = ligne.h / HAUTEUR
    for (let y = 0; y < HAUTEUR; y++) {
      p[0] = p[1] = p[2] = 0
      for (let j = 0; j < k; j++) {
        const v = (y + (j + 0.5) / k) * pas - ligne.h / 2
        for (let i = 0; i < k; i++) {
          const u = ((i + 0.5) / k - 0.5) * pas
          pixel(img, cx + tx * u - ty * v - 0.5, cy + ty * u + tx * v - 0.5, p)
        }
      }
      const q = 1 / (k * k)
      const o = y * L + x
      t[o] = p[2] * q
      t[plan + o] = p[1] * q
      t[2 * plan + o] = p[0] * q
    }
  }
  return { t, L }
}

// ---------- 3. Lecture des bandelettes ----------
/** Suite de probabilités (T × C) → { texte, score, lettres: [{ c, p, x, alt }] } ; caracteres[0] = blanc */
export function decoder(P, debut, T, C, caracteres, largeurUtile = 1) {
  const lettres = []
  let prec = 0
  for (let t = 0; t < T; t++) {
    const o = debut + t * C
    let m = 0
    let pm = -1
    for (let c = 0; c < C; c++)
      if (P[o + c] > pm) {
        pm = P[o + c]
        m = c
      }
    if (m !== 0) {
      const der = lettres[lettres.length - 1]
      if (m === prec) {
        // même lettre sur plusieurs colonnes : la colonne la plus sûre compte
        if (pm > der.p) Object.assign(der, { p: pm, o, x: (t + 0.5) / T })
      } else lettres.push({ m, p: pm, o, x: (t + 0.5) / T })
    }
    prec = m
  }
  const sortie = lettres.map(({ m, p, o, x }) => {
    const l = { c: caracteres[m] ?? '', p, x: x / largeurUtile }
    if (p < 0.92) {
      // autres lectures possibles de cette lettre
      const alt = []
      for (let c = 1; c < C; c++) if (c !== m && P[o + c] > 0.015) alt.push([caracteres[c], P[o + c]])
      l.alt = alt.sort((a, b) => b[1] - a[1]).slice(0, 4)
    }
    return l
  })
  const n = sortie.length
  return { texte: sortie.map((l) => l.c).join(''), score: n ? sortie.reduce((s, l) => s + l.p, 0) / n : 0, lettres: sortie }
}

async function lireLignes(moteur, img, lignes, options, onAvance = () => {}) {
  const bandes = lignes.map((l, i) => ({ i, ...bandelette(img, l, options) }))
  bandes.sort((a, b) => a.L - b.L)
  // lots de largeurs voisines (peu de vide ajouté), de taille limitée (mémoire de la tablette)
  const lots = []
  for (const b of bandes) {
    const lot = lots[lots.length - 1]
    if (lot && lot.length < 8 && b.L * (lot.length + 1) < 3800 && b.L < lot[0].L * 1.25 + 24) lot.push(b)
    else lots.push([b])
  }
  const total = bandes.reduce((s, b) => s + b.L, 0)
  let fait = 0
  const res = new Array(lignes.length)
  const traiter = async (lot) => {
    const L = Math.ceil(Math.max(...lot.map((b) => b.L)) / 8) * 8
    const t = new Float32Array(lot.length * 3 * HAUTEUR * L)
    lot.forEach((b, n) => {
      for (let c = 0; c < 3; c++)
        for (let y = 0; y < HAUTEUR; y++) {
          const o = ((n * 3 + c) * HAUTEUR + y) * L
          const s = (c * HAUTEUR + y) * b.L
          for (let x = 0; x < b.L; x++) t[o + x] = b.t[s + x] / 127.5 - 1
        }
    })
    const { P, T, C } = await moteur.lire(t, lot.length, HAUTEUR, L)
    lot.forEach((b, n) => {
      res[b.i] = decoder(P, n * T * C, T, C, moteur.caracteres, b.L / L)
      fait += b.L
    })
    onAvance(fait / total)
  }
  // les gros lots d'abord, sur un ou deux cœurs (moteur.coeurs)
  const file = lots.reverse()
  const travailler = async () => {
    while (file.length) await traiter(file.shift())
  }
  await Promise.all(Array.from({ length: moteur.coeurs || 1 }, travailler))
  return res
}

// ---------- 4. Sens de la photo ----------
const nbLettres = (t) => (t.match(/\p{L}/gu) || []).length
async function trouverSens(moteur, img, lignes) {
  const longues = lignes.map((l) => ({ l, r: longueur(l.pts) / l.h })).filter((x) => x.r > 2.5)
  const poids = (v) => longues.filter((x) => x.l.vertical === v).reduce((s, x) => s + x.r, 0)
  const vertical = poids(true) > poids(false)
  const choix = longues
    .filter((x) => x.l.vertical === vertical)
    // des lignes de longueur moyenne : assez de lettres pour juger, vite lues
    .sort((a, b) => Math.abs(a.r - 9) - Math.abs(b.r - 9))
    .slice(0, 5)
    .map((x) => x.l)
  if (!choix.length) return 0
  const note = (rs) => rs.reduce((s, r) => s + r.score * nbLettres(r.texte), 0) / Math.max(1, rs.reduce((s, r) => s + nbLettres(r.texte), 0))
  // une ligne horizontale se lit de gauche à droite ; une ligne verticale, de haut en bas (photo
  // tournée d'un quart de tour à droite) ou de bas en haut
  const endroit = note(await lireLignes(moteur, img, choix, {}))
  if (!vertical && endroit > 0.93) return 0
  const envers = note(await lireLignes(moteur, img, choix, { inverse: true }))
  if (vertical) return endroit >= envers ? -1 : 1
  return envers > endroit + 0.05 ? 2 : 0
}

// ---------- 5. Aplatir la page ----------
// Pente des lignes en tout point de la page = polynôme en (x, y), ajusté sur toutes les lignes ;
// chaque ligne de la page aplatie suit alors cette pente dans la photo.
const termes = (x, y) => [1, x, x * x, x * x * x, y, x * y, x * x * y, y * y, x * y * y]
export function champDePente(lignes, l, h) {
  const utiles = lignes.filter((q) => !q.vertical && longueur(q.pts) > q.h * 4)
  if (utiles.length < 3) return null
  const hm = mediane(utiles.map((q) => q.h))
  const angles = utiles.map((q) => {
    const a = q.pts[0]
    const b = q.pts[q.pts.length - 1]
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  })
  const theta = mediane(angles)
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const cx = l / 2
  const cy = h / 2
  const droit = ([x, y]) => [(x - cx) * cos + (y - cy) * sin, -(x - cx) * sin + (y - cy) * cos]
  const R = Math.max(l, h) / 2
  const mesures = []
  for (const q of utiles) {
    const p = q.pts.map(droit)
    // (les bouts débordent du texte : on les laisse de côté)
    for (let i = 2; i + 5 < p.length; i += 3) {
      const dx = p[i + 4][0] - p[i][0]
      if (dx < 1) continue
      mesures.push({ x: p[i + 2][0] / R, y: p[i + 2][1] / R, s: (p[i + 4][1] - p[i][1]) / dx, w: Math.min(dx / hm, 6), dx })
    }
  }
  if (mesures.length < 12) return null
  let coef = null
  for (let passe = 0; passe < 4; passe++) {
    const n = 9
    const A = Array.from({ length: n }, () => new Float64Array(n + 1))
    let tot = 0
    for (const m of mesures) {
      const f = termes(m.x, m.y)
      const w = m.w * (m.r ?? 1)
      tot += w
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) A[i][j] += w * f[i] * f[j]
        A[i][n] += w * f[i] * m.s
      }
    }
    // prudence : les termes compliqués doivent être vraiment utiles (peu de lignes = page simple)
    for (let i = 1; i < n; i++) A[i][i] += tot * (i === 1 || i === 4 ? 1e-3 : 4e-3)
    coef = resoudre(A)
    const ecarts = mesures.map((m) => Math.abs(m.s - termes(m.x, m.y).reduce((s, f, i) => s + f * coef[i], 0)))
    const med = Math.max(0.004, mediane(ecarts))
    mesures.forEach((m, i) => (m.r = 1 / (1 + (ecarts[i] / (2.5 * med)) ** 2)))
  }
  // les bornes où l'on connaît vraiment la pente (au-delà : on garde celle du bord)
  const xs = mesures.map((m) => m.x)
  const ys = mesures.map((m) => m.y)
  const [bx0, bx1, by0, by1] = [Math.min(...xs) - 0.03, Math.max(...xs) + 0.03, Math.min(...ys) - 0.03, Math.max(...ys) + 0.03]
  const pente = (x, y) => {
    const f = termes(borner(x / R, bx0, bx1), borner(y / R, by0, by1))
    let s = 0
    for (let i = 0; i < 9; i++) s += f[i] * coef[i]
    return borner(s, -0.6, 0.6)
  }
  return { theta, pente, hm, cx, cy, cos, sin }
}

export function aplatir(img, lignes) {
  const ch = champDePente(lignes, img.l, img.h)
  if (!ch) return null
  const { theta, pente, hm, cx, cy, cos, sin } = ch
  // la feuille tourne dans le cadre : image un peu plus grande pour ne rien couper
  const L = Math.ceil(img.l * Math.abs(cos) + img.h * Math.abs(sin))
  const H = Math.ceil(img.h * Math.abs(cos) + img.l * Math.abs(sin))
  const PAS = 16
  const nx = Math.ceil(L / PAS) + 1
  const ny = Math.ceil(H / PAS) + 1
  const grille = new Float32Array(nx * ny)
  const milieu = nx >> 1
  let deviation = 0
  for (let j = 0; j < ny; j++) {
    const y0 = j * PAS - H / 2
    grille[j * nx + milieu] = y0
    for (const sens of [1, -1]) {
      let y = y0
      for (let i = milieu; i + sens >= 0 && i + sens < nx; i += sens) {
        const x = i * PAS - L / 2
        const demi = y + (sens * PAS * pente(x, y)) / 2
        y += sens * PAS * pente(x + (sens * PAS) / 2, demi)
        grille[j * nx + i + sens] = y
        if (j > 2 && j < ny - 3) deviation = Math.max(deviation, Math.abs(y - y0))
      }
    }
  }
  // déjà bien droite : inutile de recalculer l'image (elle perdrait un peu de netteté)
  if (deviation < hm * 0.25 && Math.abs(theta) < 0.006) return null
  const d = new Uint8ClampedArray(L * H * 4)
  const p = [0, 0, 0]
  for (let y = 0; y < H; y++) {
    const j = Math.min(ny - 2, (y / PAS) | 0)
    const fy = y / PAS - j
    for (let x = 0; x < L; x++) {
      const i = Math.min(nx - 2, (x / PAS) | 0)
      const fx = x / PAS - i
      const g = j * nx + i
      const v = (grille[g] * (1 - fx) + grille[g + 1] * fx) * (1 - fy) + (grille[g + nx] * (1 - fx) + grille[g + nx + 1] * fx) * fy
      const u = x - L / 2
      const o = (y * L + x) * 4
      p[0] = p[1] = p[2] = 0
      pixel(img, cx + u * cos - v * sin, cy + u * sin + v * cos, p)
      d[o] = p[0]
      d[o + 1] = p[1]
      d[o + 2] = p[2]
      d[o + 3] = 255
    }
  }
  // point de la page aplatie → abscisse dans la photo
  const xPhoto = ([x, y]) => {
    const i = borner(Math.round(x / PAS), 0, nx - 1)
    const j = borner(Math.round(y / PAS), 0, ny - 1)
    return cx + (x - L / 2) * cos - (grille[j * nx + i] + (y - j * PAS)) * sin
  }
  return { d, l: L, h: H, deviation: deviation / hm, theta, xPhoto }
}

// ---------- Tout ensemble ----------
export function enGris({ d, l, h }) {
  const g = new Uint8Array(l * h)
  for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (d[j] * 77 + d[j + 1] * 150 + d[j + 2] * 29) >> 8
  return g
}
const COTE = 1280
/**
 * Lit une photo de page. onAvance(0 → 1).
 * Renvoie { largeur, hauteur, gris (page aplatie), rotation (quarts de tour), lignes: [{ texte, score, poly, lettres }], temps }
 */
export async function lirePage(moteur, image, onAvance = () => {}) {
  const t0 = Date.now()
  const temps = {}
  const top = (nom) => (temps[nom] = Date.now() - t0)
  let img = image
  let cote = COTE
  let lignes = await detecter(moteur, img, cote)
  top('detection')
  onAvance(0.15)
  if (!lignes.length) return { largeur: img.l, hauteur: img.h, gris: enGris(img), rotation: 0, lignes: [], temps }

  let refaire = false
  const rotation = await trouverSens(moteur, img, lignes)
  if (rotation) {
    img = tourner(img, rotation)
    lignes = await detecter(moteur, img, cote)
  }
  top('sens')
  onAvance(0.25)

  const plate = aplatir(img, lignes)
  if (plate) {
    img = plate
    refaire = true
  }
  top('aplatir')
  // taille des lettres dans l'image donnée au détecteur : ni trop petites, ni énormes
  const e = cote / Math.max(img.l, img.h)
  const hLigne = mediane(lignes.filter((l) => !l.vertical).map((l) => l.h)) * e
  if (hLigne && (hLigne < 17 || hLigne > 90)) {
    const voulu = borner((cote * (hLigne < 17 ? 23 : 60)) / hLigne, 480, Math.min(2240, Math.max(img.l, img.h) * 1.5))
    if (Math.abs(voulu / cote - 1) > 0.15) {
      cote = Math.round(voulu)
      refaire = true
    }
  }
  if (refaire) lignes = await detecter(moteur, img, cote)
  lignes = reprendreDecoupage(lignes, videDans(img))
  top('detection2')
  onAvance(0.4)

  const lues = await lireLignes(moteur, img, lignes, {}, (p) => onAvance(0.4 + 0.6 * p))
  top('lecture')
  temps.coeurs = moteur.coeurs || 1
  // ligne qui touche le bord gauche ou droit de la PHOTO (bout de la page voisine)
  const large = plate ? (rotation % 2 ? image.h : image.l) : img.l
  const bord = (p) => {
    const x = plate ? plate.xPhoto(p) : p[0]
    return x < large * 0.012 ? 'g' : x > large * 0.988 ? 'd' : ''
  }
  return {
    largeur: img.l,
    hauteur: img.h,
    gris: enGris(img),
    rotation,
    aplatie: plate ? { deviation: plate.deviation, theta: plate.theta } : null,
    cote,
    temps,
    lignes: lignes
      .map((l, i) => ({ texte: lues[i].texte, score: lues[i].score, lettres: lues[i].lettres, poly: cadre(l), bords: l.vertical ? '' : bord(l.pts[0]) + bord(l.pts[l.pts.length - 1]) }))
      .filter((l) => l.texte.trim()),
  }
}

// cadre (4 coins) d'une ligne : sur sa droite moyenne (la page est déjà aplatie)
function cadre({ pts, h, vertical }) {
  const a = pts[0]
  const b = pts[pts.length - 1]
  if (vertical) return [[a[0] + h / 2, a[1]], [b[0] + h / 2, b[1]], [b[0] - h / 2, b[1]], [a[0] - h / 2, a[1]]]
  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length
  const my = ys.reduce((s, y) => s + y, 0) / ys.length
  let sxy = 0
  let sxx = 0
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
  }
  const k = sxx ? sxy / sxx : 0
  const y = (x) => my + k * (x - mx)
  return [[a[0], y(a[0]) - h / 2], [b[0], y(b[0]) - h / 2], [b[0], y(b[0]) + h / 2], [a[0], y(a[0]) + h / 2]]
}
