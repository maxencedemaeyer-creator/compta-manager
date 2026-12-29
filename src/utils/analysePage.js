// =============================================================
//  Appli « Lis-moi » : comprendre la page photographiée (Max, déc. 2026)
//  À partir des lignes lues par PaddleOCR (texte + position exacte) :
//   1. redresse la page (photo de travers) ;
//   2. recolle les morceaux d'une même ligne (texte justifié) ;
//   3. regroupe les lignes en blocs (paragraphes, titres, encadrés) ;
//   4. trouve les colonnes et l'ordre de lecture (de haut en bas, colonne par colonne) ;
//   5. retire les parasites : numéros de page, en-têtes et pieds de page,
//      numéros de ligne dans la marge, bout de la page voisine, taches ;
//   6. garde les lignes EXACTEMENT comme sur la feuille.
//  Résultat : le texte (format de miseEnPage.js) et la géométrie des blocs,
//  pour refaire la page à l'identique à l'écran (« Comme la feuille »).
//
//  Format du texte (en plus de celui de miseEnPage.js) :
//    « \u2028 » (séparateur de ligne Unicode) = retour à la ligne de la feuille
//    À L'INTÉRIEUR d'une phrase : la voix et les phrases l'ignorent (comme une espace),
//    l'affichage « Comme la feuille » y va à la ligne, « Texte adapté » le remplace par une espace.
// =============================================================

export const LIGNE_PAPIER = '\u2028'

const mediane = (v) => {
  const s = v.filter((x) => Number.isFinite(x)).sort((a, b) => a - b)
  return s.length ? s[s.length >> 1] : 0
}
const nbLettres = (t) => (t.match(/\p{L}/gu) || []).length
const nbMots = (t) => (t.match(/[\p{L}\p{N}]+/gu) || []).length
// à compléter : « ______ », « ......... », « ……… », case à cocher
const A_COMPLETER = /_{3,}|\.{4,}|…{2,}|☐/
const sansACompleter = (t) => t.replace(/_{3,}|\.{4,}|…{2,}|☐/g, ' ')

// ---------- 1. Lignes : géométrie redressée ----------
function geometrie(lignes, largeur, hauteur) {
  const brutes = lignes.map((l) => {
    const [a, b, c, d] = l.poly // haut-gauche, haut-droite, bas-droite, bas-gauche
    const angle = Math.atan2(b[1] - a[1] + (c[1] - d[1]), b[0] - a[0] + (c[0] - d[0]))
    return { ...l, angle, longueur: Math.hypot(b[0] - a[0], b[1] - a[1]), hauteurBrute: Math.hypot(d[0] - a[0], d[1] - a[1]) }
  })
  // inclinaison de la page : médiane des lignes assez longues
  const longues = brutes.filter((l) => l.longueur > l.hauteurBrute * 4)
  const theta = mediane((longues.length >= 3 ? longues : brutes).map((l) => l.angle))
  const cx = largeur / 2
  const cy = hauteur / 2
  const cos = Math.cos(-theta)
  const sin = Math.sin(-theta)
  const tourner = ([x, y]) => [cx + (x - cx) * cos - (y - cy) * sin, cy + (x - cx) * sin + (y - cy) * cos]
  return {
    theta,
    lignes: brutes.map((l, i) => {
      const p = l.poly.map(tourner)
      const xs = p.map((q) => q[0])
      const ys = p.map((q) => q[1])
      const x0 = Math.min(...xs)
      const x1 = Math.max(...xs)
      // pente propre de la ligne (perspective) : la hauteur de la ligne se lit perpendiculairement
      const pente = Math.tan(l.angle - theta)
      const h = l.hauteurBrute
      const yc = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4
      const xc = (x0 + x1) / 2
      return {
        id: i,
        texte: l.texte,
        blanc: l.blanc,
        incertains: l.incertains,
        longueur: l.longueur,
        n: Math.max(1, [...l.texte.trim()].length),
        nMorceaux: 1,
        score: l.score ?? 1,
        x0,
        x1,
        y0: Math.min(...ys),
        y1: Math.max(...ys),
        h,
        xc,
        yc,
        pente,
        // hauteur du centre de la ligne à l'abscisse x
        yA: (x) => yc + pente * (x - xc),
        bordGauche: l.bords !== undefined ? l.bords.includes('g') : Math.min(...l.poly.map((q) => q[0])) < largeur * 0.012,
        bordDroit: l.bords !== undefined ? l.bords.includes('d') : Math.max(...l.poly.map((q) => q[0])) > largeur * 0.988,
      }
    }),
  }
}

// ---------- 2. Recoller les morceaux d'une même ligne ----------
// Un écart large entre deux morceaux peut être une gouttière de colonnes : on ne recolle
// que si cet écart ne se retrouve pas, au même endroit, sur d'autres lignes.
function recoller(lignes) {
  const tri = [...lignes].sort((a, b) => a.x0 - b.x0)
  const memeRangee = (a, b) => {
    const h = Math.min(a.h, b.h)
    return Math.abs(a.yA(b.xc) - b.yc) < h * 0.45 && Math.max(a.h, b.h) / h < 1.45
  }
  const ecarts = [] // { xa, xb, y } : trous entre deux morceaux voisins d'une même rangée
  for (const a of tri)
    for (const b of tri) {
      if (a === b || b.x0 < a.x1 - a.h * 0.6 || !memeRangee(a, b)) continue
      const g = b.x0 - a.x1
      ecarts.push({ xa: a.x1, xb: b.x0, y: a.yc, a, b, petit: g <= Math.min(a.h, b.h) * 0.9 })
    }
  // nombre d'autres rangées qui ont un trou au même endroit
  const alignes = (e) =>
    ecarts.filter((f) => f !== e && Math.abs(f.y - e.y) > e.a.h * 0.6 && Math.min(e.xb, f.xb) - Math.max(e.xa, f.xa) > Math.min(e.a.h, e.b.h) * 0.3).length
  const fusionner = new Map() // a.id → b
  for (const e of ecarts) {
    const h = Math.min(e.a.h, e.b.h)
    const g = e.xb - e.xa
    if (g > h * 3.2) continue // trop loin : deux choses différentes (« Prénom : … Date : … »)
    // tailles de lettres différentes de part et d'autre d'un vrai trou : texte et légende d'image
    if (g > h * 0.5 && Math.max(e.a.h, e.b.h) / h > 1.18) continue
    // colonnes : le même trou se répète sur d'autres rangées
    // (même un trou étroit : la gouttière d'un journal en 3 colonnes fait moins d'une ligne
    //  de haut ; les grands espaces d'un texte justifié, eux, ne s'alignent pas d'une rangée à l'autre)
    const n = alignes(e)
    // le morceau de droite commence au bord gauche d'une colonne (où commencent au moins trois
    // autres lignes) : début de colonne, même si le moteur a lu un trou presque nul
    const debutsAlignes = tri.filter((x) => x !== e.b && Math.abs(x.x0 - e.b.x0) < h * 0.5 && Math.abs(x.yc - e.b.yc) > h * 0.6).length
    if ((debutsAlignes >= 3 || (debutsAlignes >= 1 && (g > h * 0.5 || Math.max(e.a.h, e.b.h) / h > 1.15))) && e.b.x0 - e.a.x0 > h * 3) continue
    // (trou étroit : il faut qu'il se répète sur d'autres rangées, ou qu'il se répète une fois
    //  et que le morceau de droite commence là où commence une autre ligne — légende d'image)
    if (e.petit ? (n >= 2 && g > h * 0.35) || (n >= 1 && debutsAlignes >= 1 && g > h * 0.2) : n >= 2 || (g > h * 1.4 && n >= 1)) continue
    const prec = fusionner.get(e.a.id)
    if (!prec || prec.x0 > e.b.x0) fusionner.set(e.a.id, e.b)
  }
  const absorbe = new Set()
  const resultat = []
  for (const a of tri) {
    if (absorbe.has(a.id)) continue
    let cur = { ...a, morceaux: [a] }
    let suivant = fusionner.get(a.id)
    while (suivant && !absorbe.has(suivant.id)) {
      absorbe.add(suivant.id)
      cur.morceaux.push(suivant)
      suivant = fusionner.get(suivant.id)
    }
    if (cur.morceaux.length > 1) {
      const m = cur.morceaux
      const xc = (m[0].x0 + m[m.length - 1].x1) / 2
      const x0 = m[0].x0
      cur = {
        ...cur,
        texte: m.map((x) => x.texte.trim()).join(' '),
        x0,
        x1: Math.max(...m.map((x) => x.x1)),
        y0: Math.min(...m.map((x) => x.y0)),
        y1: Math.max(...m.map((x) => x.y1)),
        h: mediane(m.map((x) => x.h)),
        longueur: m.reduce((t, x) => t + x.longueur, 0),
        n: m.reduce((t, x) => t + x.n, 0),
        nMorceaux: m.length,
        score: Math.min(...m.map((x) => x.score)),
        incertains: m.some((x) => x.incertains) ? m.flatMap((x) => x.incertains || []) : undefined,
        xc,
        bordGauche: m[0].bordGauche,
        bordDroit: m[m.length - 1].bordDroit,
      }
    }
    resultat.push(cur)
  }
  return resultat
}

// ---------- 2 bis. Taille de la police de chaque ligne ----------
// La largeur d'un caractère suit la taille de la police (la hauteur des cadres de
// PaddleOCR, elle, varie peu d'une police à l'autre). Chaque cadre a une petite marge
// fixe aux deux bouts : longueur ≈ marge + n × largeur d'un caractère. La marge est
// estimée sur la page (droite des moindres carrés sur les lignes assez longues).
function calibrerChasse(lignes) {
  const hm = mediane(lignes.map((l) => l.h)) || 1
  const pts = lignes.filter((l) => l.n >= 10 && l.nMorceaux === 1)
  let marge = 0.4 // en hauteurs de ligne
  if (pts.length >= 4) {
    const mx = pts.reduce((t, l) => t + l.n, 0) / pts.length
    const my = pts.reduce((t, l) => t + l.longueur, 0) / pts.length
    let sxy = 0
    let sxx = 0
    for (const l of pts) {
      sxy += (l.n - mx) * (l.longueur - my)
      sxx += (l.n - mx) ** 2
    }
    if (sxx > 0) {
      const k = sxy / sxx
      marge = Math.max(0, Math.min(1.2, (my - k * mx) / hm))
    }
  }
  for (const l of lignes) l.chasse = Math.max(l.longueur * 0.3, l.longueur - marge * l.h * l.nMorceaux) / l.n
  return lignes
}

// ---------- 3. Blocs ----------
function blocs(lignes) {
  const tri = [...lignes].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
  const liste = []
  for (const l of tri) {
    let meilleur = null
    let meilleurEcart = Infinity
    for (const b of liste) {
      const d = b.lignes[b.lignes.length - 1]
      const h = Math.min(d.h, l.h)
      const rapport = Math.max(d.h, l.h) / h
      // ligne juste en dessous (interligne normal), même colonne, même taille de lettres
      const dy = l.yc - d.yA(l.xc)
      if (dy < h * 0.6 || dy > Math.max(d.h, l.h) * 1.6) continue
      if (rapport > 1.35) continue
      // le bloc n'est encore qu'un titre (court, sans ponctuation, lettres plus hautes) : la
      // ligne de texte en dessous commence un autre bloc
      if (b.lignes.length === 1 && d.n < 30 && d.n < l.n * 0.6 && d.h > l.h * 1.1 && !/[.,;:!?…»]$/.test(d.texte.trim())) continue
      // taille de police différente (titre au-dessus d'un paragraphe…)
      // (la chasse d'une ligne très courte est peu fiable : une fin de paragraphe « ruche. »
      //  est alors acceptée si elle tombe au pas régulier du bloc, au bord gauche)
      const chasseBloc = mediane(b.lignes.map((x) => x.chasse))
      const rc = l.chasse / chasseBloc
      const pas = b.pas?.length ? mediane(b.pas) : 0
      const aligne = Math.abs(l.x0 - b.x0) < h * 1.5 && rapport < 1.3
      const auPas = pas > 0 ? dy > pas * 0.8 && dy < pas * 1.3 : d.n >= 20 && dy < Math.max(d.h, l.h) * 1.45
      const finCourte = l.n < 12 && pas > 0 && auPas && aligne
      // même bord gauche, même hauteur, interligne régulier : on tolère plus d'écart de chasse
      // (lettres grasses, majuscules, ligne justifiée…)
      // ligne justifiée (mêmes bords gauche et droit que la précédente) : ses espaces sont
      // étirées, sa chasse paraît plus grande qu'elle n'est (colonnes étroites d'un journal)
      const justifiee = aligne && Math.abs(l.x1 - d.x1) < h * 0.8
      const [cMin, cMaxi] = aligne && auPas && rapport < 1.25 ? [0.76, justifiee ? 2 : 1.3] : [0.86, 1.15]
      if ((rc > cMaxi || rc < cMin) && !finCourte) continue
      // même colonne : la ligne est sous la précédente (ou commence au même bord gauche)
      const recouvre = Math.min(d.x1, l.x1) - Math.max(d.x0, l.x0)
      const memeBordGauche = Math.abs(l.x0 - b.x0) < h * 2.5 && recouvre > -h
      if (recouvre < Math.min(d.x1 - d.x0, l.x1 - l.x0) * 0.5 && !memeBordGauche) continue
      // pas d'autre ligne au milieu (sinon on sauterait par-dessus)
      if (dy < meilleurEcart) {
        meilleur = b
        meilleurEcart = dy
      }
    }
    if (meilleur) {
      ;(meilleur.pas ??= []).push(meilleurEcart)
      meilleur.lignes.push(l)
      meilleur.x0 = Math.min(meilleur.x0, l.x0)
      meilleur.x1 = Math.max(meilleur.x1, l.x1)
      meilleur.y1 = Math.max(meilleur.y1, l.y1)
    } else liste.push({ lignes: [l], x0: l.x0, x1: l.x1, y0: l.y0, y1: l.y1 })
  }
  // titre court collé à son paragraphe (sa chasse, sur peu de lettres, a paru normale) :
  // première ligne plus haute, sans ponctuation finale, et plus d'espace sous elle qu'entre
  // les lignes du paragraphe → bloc à part
  for (let i = 0; i < liste.length; i++) {
    const b = liste[i]
    if (b.lignes.length < 3) continue
    const [l0, ...reste] = b.lignes
    const hCorps = mediane(reste.map((x) => x.h))
    const pasCorps = mediane(b.pas.slice(1))
    // (ou : une ligne courte sans ponctuation au-dessus d'une liste — « Ingrédients », « Préparation »)
    const liste_ = reste.length >= 2 && reste.every((x) => /^\s*(?:[•●▪◦■□➢►▶✓✔·*]|\d{1,2}[.)])\s*\S/.test(x.texte))
    const enTete = l0.n < 30 && !/[.,;:!?…»]$/.test(l0.texte.trim()) && !/^\s*(?:[•●▪◦■□➢►▶✓✔·*]|\d{1,2}[.)])/.test(l0.texte)
    if (enTete && ((l0.h > hCorps * 1.1 && b.pas[0] > pasCorps * 1.25) || (liste_ && nbMots(l0.texte) <= 4))) {
      liste.splice(i, 1, { lignes: [l0], titreCourt: true, x0: l0.x0, x1: l0.x1, y0: l0.y0, y1: l0.y1 }, { lignes: reste, pas: b.pas.slice(1), x0: Math.min(...reste.map((x) => x.x0)), x1: Math.max(...reste.map((x) => x.x1)), y0: Math.min(...reste.map((x) => x.y0)), y1: b.y1 })
      i++
    }
  }
  for (const b of liste) {
    b.h = mediane(b.lignes.map((l) => l.h))
    b.chasse = mediane(b.lignes.map((l) => l.chasse))
  }
  return liste
}

// ---------- 4. Ordre de lecture : découpe en bandes et colonnes (« XY-cut ») ----------
// Les boîtes du moteur débordent un peu autour des lettres : pour chercher les gouttières entre
// colonnes, on les rétrécit de « marge » de chaque côté (colonnes serrées d'un journal).
function couper(elements, sens, seuil, marge = 0) {
  // sens 'y' : bandes horizontales ; 'x' : colonnes
  const [d, f] = sens === 'y' ? ['y0', 'y1'] : ['x0', 'x1']
  const debut = (e) => e[d] + Math.min(marge, (e[f] - e[d]) * 0.25)
  const fin_ = (e) => e[f] - Math.min(marge, (e[f] - e[d]) * 0.25)
  const tri = [...elements].sort((a, b) => debut(a) - debut(b))
  const groupes = []
  let cur = null
  let fin = -Infinity
  for (const e of tri) {
    if (cur && debut(e) < fin + seuil) {
      cur.push(e)
      fin = Math.max(fin, fin_(e))
    } else {
      cur = [e]
      groupes.push(cur)
      fin = fin_(e)
    }
  }
  return groupes
}
// gouttières (trous verticaux) d'une bande : intervalles [x0, x1]
function gouttieres(elements, h) {
  const cols = couper(elements, 'x', 0, h * 0.25)
  const g = []
  for (let i = 1; i < cols.length; i++) g.push([Math.max(...cols[i - 1].map((e) => e.x1)), Math.min(...cols[i].map((e) => e.x0))])
  return g
}
// un élément traverse la gouttière s'il y entre franchement (les bords des colonnes ne sont pas
// parfaitement droits sur une photo : petite tolérance)
const traverse = (elements, [a, b], h = 0) => {
  const tol = Math.min(h * 0.6, (b - a) * 0.45)
  return elements.some((e) => e.x0 < b - tol && e.x1 > a + tol)
}

export function ordreDeLecture(elements, hauteurLigne = 0) {
  const h = hauteurLigne
  if (elements.length <= 1) return [...elements]
  // 1) colonnes sur toute la hauteur
  const colonnes = couper(elements, 'x', 0, h * 0.25)
  // (« Classe : ...... » seul à droite, sur la même rangée que la première — ou la dernière —
  //  ligne du reste : ce n'est pas une colonne, mais l'autre moitié de cette rangée)
  const aCote = (c) =>
    c.length <= 2 &&
    colonnes.some((o) => o !== c && o.length >= 3) &&
    colonnes.every((o) => {
      if (o === c) return true
      const y0 = Math.min(...c.map((e) => e.y0))
      const y1 = Math.max(...c.map((e) => e.y1))
      const tri = [...o].sort((a, b) => a.y0 - b.y0)
      const chev = tri.filter((e) => e.y0 < y1 && e.y1 > y0)
      return chev.length === 0 ? o.length <= 2 : chev.length === 1 && (chev[0] === tri[0] || chev[0] === tri[tri.length - 1])
    })
  if (colonnes.length > 1 && !colonnes.some(aCote)) return colonnes.flatMap((c) => ordreDeLecture(c, h))
  // 2) bandes horizontales, puis on regroupe les bandes qui partagent les mêmes colonnes
  //    (sinon on lirait d'une colonne à l'autre, ligne par ligne)
  const bandes = couper(elements, 'y', -h * 0.2)
  if (bandes.length === 1) return [...elements].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
  const groupes = []
  for (const bande of bandes) {
    const der = groupes[groupes.length - 1]
    if (der) {
      const communes = (der.gouttieres || []).filter((g) => !traverse(bande, g, h))
      // (une ligne centrée sur la page, au-dessus des colonnes — sous-titre, date — reste à part)
      const bx0 = Math.min(...elements.map((e) => e.x0))
      const bx1 = Math.max(...elements.map((e) => e.x1))
      const dx0 = Math.min(...der.elements.map((e) => e.x0))
      const dx1 = Math.max(...der.elements.map((e) => e.x1))
      const centree = !der.gouttieres?.length && Math.abs((dx0 + dx1) / 2 - (bx0 + bx1) / 2) < (bx1 - bx0) * 0.08
      const siennes = centree ? [] : gouttieres(bande, h).filter((g) => !traverse(der.elements, g, h))
      if (communes.length || siennes.length) {
        der.elements.push(...bande)
        der.gouttieres = communes.length ? communes : siennes
        der.n++
        continue
      }
    }
    groupes.push({ elements: [...bande], gouttieres: gouttieres(bande, h), n: 1 })
  }
  return groupes.flatMap((g) => {
    // (tout est resté d'un seul groupe : on lit colonne par colonne, sans recommencer à l'infini)
    if (g.elements.length === elements.length && colonnes.length > 1) return colonnes.flatMap((c) => ordreDeLecture(c, h))
    if (g.n > 1 && couper(g.elements, 'x', 0, h * 0.25).length > 1) return ordreDeLecture(g.elements, h)
    if (g.n > 1) return [...g.elements].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    const cols = couper(g.elements, 'x', 0, h * 0.25)
    return cols.length > 1 ? cols.flatMap((c) => ordreDeLecture(c, h)) : [...g.elements].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
  })
}

// ---------- 4 ter. Alignement d'un bloc sur la page ----------
function alignement(b, lignes, X0, X1) {
  const L = X1 - X0
  if (b.x1 - b.x0 > L * 0.85 || !lignes.length) return {}
  const centre = (X0 + X1) / 2
  const centres = lignes.map((l) => (l.x0 + l.x1) / 2)
  // plusieurs lignes : elles ne commencent pas toutes au même bord gauche (sinon : texte aligné à
  // gauche, par exemple la colonne du milieu d'un journal)
  const x0s = lignes.map((l) => l.x0)
  if (lignes.length > 1 && Math.max(...x0s) - Math.min(...x0s) < b.h) return {}
  if (Math.abs((b.x0 + b.x1) / 2 - centre) < L * 0.03 && centres.every((c) => Math.abs(c - centre) < b.h * 1.2)) return { a: 'c' }
  if (b.x0 > X0 + L * 0.4 && Math.abs(b.x1 - X1) < L * 0.015 && lignes.every((l) => Math.abs(l.x1 - b.x1) < b.h)) return { a: 'd' }
  return {}
}

// ---------- 4 bis. Tableaux : lus ligne par ligne (« la vache – le veau – elle meugle ») ----------
// Un tableau = au moins 3 rangées de cellules courtes (≤ 4 mots) venant de 2 blocs ou plus.
// Ses blocs (une colonne chacun) sont redécoupés en cellules, rangées dans l'ordre des rangées.
function lireTableaux(ordre, h) {
  const court = (b) => b.lignes.every((l) => nbMots(l.texte) <= 4)
  const candidats = ordre.filter(court)
  if (candidats.length < 2) return ordre
  const cellules = candidats.flatMap((b) => b.lignes.map((l) => ({ l, b })))
  // rangées : cellules à la même hauteur
  const rangees = []
  for (const c of [...cellules].sort((a, b) => a.l.yc - b.l.yc)) {
    const r = rangees.find((x) => Math.abs(x.yc - c.l.yc) < h * 0.6)
    if (r) r.cellules.push(c)
    else rangees.push({ yc: c.l.yc, cellules: [c] })
  }
  const pleines = rangees.filter((r) => new Set(r.cellules.map((c) => c.b)).size >= 2)
  if (pleines.length < 3) return ordre
  const blocsTableau = new Set(pleines.flatMap((r) => r.cellules.map((c) => c.b)))
  // toutes les lignes de ces blocs doivent être dans une rangée du tableau
  for (const b of blocsTableau) if (!b.lignes.every((l) => pleines.some((r) => r.cellules.some((c) => c.l === l)))) blocsTableau.delete(b)
  const lignesTableau = pleines.map((r) => ({ ...r, cellules: r.cellules.filter((c) => blocsTableau.has(c.b)) })).filter((r) => r.cellules.length >= 2)
  if (lignesTableau.length < 3 || blocsTableau.size < 2) return ordre
  const nouveaux = lignesTableau.flatMap((r) =>
    r.cellules
      .sort((a, b) => a.l.x0 - b.l.x0)
      .map(({ l }) => ({ lignes: [l], x0: l.x0, x1: l.x1, y0: l.y0, y1: l.y1, h: l.h, chasse: l.chasse, cellule: true }))
  )
  const premier = ordre.findIndex((b) => blocsTableau.has(b))
  const reste = ordre.filter((b) => !blocsTableau.has(b))
  const avant = ordre.slice(0, premier).filter((b) => !blocsTableau.has(b)).length
  return [...reste.slice(0, avant), ...nouveaux, ...reste.slice(avant)]
}

// ---------- 5. Parasites ----------
const RE_NUMERO_PAGE = /^[\s\-–—.·•|]*(?:p(?:age|\.)?\s*)?\d{1,4}(?:\s*(?:\/|sur)\s*\d{1,4})?[\s\-–—.·•|]*$/i
const RE_PIED = /©|copyright|reproduction|photocopi|éditions?\b|www\.|https?:|\.(?:com|be|fr|org)\b|tous droits|isbn/i

function retirerParasites(liste, { largeur, hauteur }) {
  const retires = []
  const retirer = (b, raison) => {
    // « Nom : ______ », « Date : ........ » en haut de la feuille : à garder (sauf sur la page voisine ;
    //  un trait ou des pointillés seuls, eux, peuvent être le filet d'un en-tête ou d'un pied de page)
    if (!raison.startsWith('page voisine') && b.lignes.some((l) => /[\p{L}]\s*:?\s*(?:_{3,}|\.{4,}|…{2,})/u.test(l.texte))) return
    b.retire = raison
    retires.push({ raison, texte: b.lignes.map((l) => l.texte).join(' / ') })
  }
  // taille des lettres du texte courant : lignes des blocs de 2 lignes ou plus (sinon toutes)
  const lignesCorps = liste.filter((b) => b.lignes.length >= 2).flatMap((b) => b.lignes)
  const corps = mediane(lignesCorps.map((l) => l.h)) || mediane(liste.flatMap((b) => b.lignes.map((l) => l.h)))
  // taille de police du texte courant (largeur d'un caractère)
  const chasse = mediane((lignesCorps.length ? lignesCorps : liste.flatMap((b) => b.lignes)).map((l) => l.chasse))

  // a) bout de la page voisine, coupé par le bord de la photo
  for (const b of liste) {
    const n = b.lignes.length
    const coupees = b.lignes.filter((l) => l.bordGauche || l.bordDroit).length
    if (coupees >= Math.max(1, n * 0.5)) retirer(b, 'page voisine (coupée par le bord)')
  }
  //    … et le reste de cette page voisine, entier sur la photo (sa dernière colonne) : tout ce qui
  //    est du même côté que lui, au-delà du pli du livre (le plus grand trou vertical)
  for (const cote of ['gauche', 'droite']) {
    const voisins = liste.filter((b) => b.retire && b.lignes.some((l) => (cote === 'gauche' ? l.bordGauche : l.bordDroit)))
    if (!voisins.length) continue
    const cols = couper(liste.filter((b) => !b.retire || voisins.includes(b)), 'x', 0, corps * 0.25)
    if (cols.length < 2) continue
    const bornes = cols.map((c) => ({ c, x0: Math.min(...c.map((b) => b.x0)), x1: Math.max(...c.map((b) => b.x1)) }))
    let pli = -1
    let large = corps * 2.5
    for (let i = 1; i < bornes.length; i++) {
      const trou = bornes[i].x0 - bornes[i - 1].x1
      // le pli est du côté de la page voisine, avant le milieu de la photo
      const xPli = (bornes[i].x0 + bornes[i - 1].x1) / 2
      if (trou > large && (cote === 'gauche' ? xPli < largeur * 0.6 : xPli > largeur * 0.4)) {
        large = trou
        pli = i
      }
    }
    if (pli < 0) continue
    const cotePli = cote === 'gauche' ? bornes.slice(0, pli) : bornes.slice(pli)
    if (!cotePli.some((x) => x.c.some((b) => voisins.includes(b)))) continue
    for (const x of cotePli) for (const b of x.c) if (!b.retire) retirer(b, 'page voisine (au-delà du pli)')
  }
  // b) taches, traits, bruit : peu de lettres et lecture incertaine
  for (const b of liste) {
    if (b.retire) continue
    const t = b.lignes.map((l) => l.texte).join(' ')
    const lettres = nbLettres(t)
    const score = mediane(b.lignes.map((l) => l.score))
    // lignes à compléter (trouvées dans l'image par blancs.js, ou lues par le moteur) : gardées
    if (A_COMPLETER.test(t) || b.lignes.every((l) => l.blanc)) continue
    if (lettres === 0 && !/\d/.test(t)) retirer(b, 'tache')
    else if (score < 0.55 && lettres < 6) retirer(b, 'tache')
    else if (lettres > 0 && lettres / t.replace(/\s/g, '').length < 0.35 && !/\d/.test(t)) retirer(b, 'tache')
  }
  const restants = () => liste.filter((b) => !b.retire)
  const gros = restants().filter((b) => b.lignes.length >= 2 || nbMots(b.lignes[0].texte) >= 4)

  // c) numéros de ligne dans la marge (5, 10, 15…) : petits nombres à côté d'un bloc de texte
  for (const b of restants()) {
    if (b.lignes.length > 1 && !b.lignes.every((l) => /^\d{1,3}$/.test(l.texte.trim()))) continue
    if (!b.lignes.every((l) => /^\d{1,3}$/.test(l.texte.trim()))) continue
    // (bord gauche du texte : la médiane, car un autre numéro « 10 fleuve… » peut être collé à une ligne)
    const voisin = gros.find((g) => g !== b && b.y0 >= g.y0 - corps && b.y1 <= g.y1 + corps && (b.x1 <= (g.lignes.length > 2 ? mediane(g.lignes.map((l) => l.x0)) : g.x0) + corps * 0.3 || b.x0 >= g.x1 - corps * 0.3))
    if (voisin) retirer(b, 'numéro de ligne (marge)')
  }

  // d) haut et bas de la page : numéros de page, en-têtes, pieds de page
  const zone = () => {
    const r = restants()
    return { y0: Math.min(...r.map((b) => b.y0)), y1: Math.max(...r.map((b) => b.y1)) }
  }
  // un élément est « en marge » s'il est en haut ou en bas, séparé du reste par un espace
  const enMarge = (b) => {
    const autres = restants().filter((x) => x !== b)
    if (!autres.length) return null
    const dessous = autres.filter((x) => x.y0 >= b.y1 - corps * 0.3)
    const dessus = autres.filter((x) => x.y1 <= b.y0 + corps * 0.3)
    const z = zone()
    if (!dessus.length || b.y0 <= z.y0 + corps * 0.5) {
      const ecart = Math.min(...dessous.map((x) => x.y0)) - b.y1
      if (!dessus.length && dessous.length) return { cote: 'haut', ecart }
    }
    if (!dessous.length || b.y1 >= z.y1 - corps * 0.5) {
      const ecart = b.y0 - Math.max(...dessus.map((x) => x.y1))
      if (!dessous.length && dessus.length) return { cote: 'bas', ecart }
    }
    return null
  }
  // plusieurs passages : un en-tête peut en cacher un autre (titre du livre + n° de page)
  for (let passe = 0; passe < 3; passe++) {
    for (const b of restants()) {
      if (b.lignes.length > 2) continue
      const t = b.lignes.map((l) => l.texte.trim()).join(' ')
      const m = enMarge(b)
      // un numéro seul : en haut ou en bas, ou isolé sur sa rangée
      if (RE_NUMERO_PAGE.test(t)) {
        if (m || b.y1 < hauteur * 0.12 || b.y0 > hauteur * 0.85) {
          retirer(b, 'numéro de page')
          continue
        }
      }
      if (!m) continue
      const petit = b.chasse < chasse * 0.86 || (b.h < corps * 0.85 && b.chasse < chasse * 0.97)
      // loin du texte (une ligne d'auteur, juste sous un poème, n'est pas un pied de page)
      const versBord = m.cote === 'haut' ? b.y1 < hauteur * 0.3 : b.y0 > hauteur * 0.7
      const loin = m.ecart > corps * 2.2 || (m.ecart > corps * 1.1 && versBord)
      const motif = RE_PIED.test(t)
      const bordPhoto = m.cote === 'haut' ? b.y1 < hauteur * 0.14 : b.y0 > hauteur * 0.86
      if (motif && b.lignes.length <= 2) {
        retirer(b, m.cote === 'haut' ? 'en-tête' : 'pied de page')
        continue
      }
      // (une légende d'image, à côté du texte, n'est ni un en-tête ni un pied de page)
      const aCote = liste.some((x) => x !== b && !x.retire && x.lignes.length >= 2 && Math.min(x.y1, b.y1) - Math.max(x.y0, b.y0) > 0)
      if (aCote && !bordPhoto) continue
      // titre courant calé à droite (« Chapitre 2 »), un peu plus petit que le texte
      const zx0 = Math.min(...restants().map((x) => x.x0))
      const zx1 = Math.max(...restants().map((x) => x.x1))
      const caleDroite = versBord && m.cote === 'haut' && nbMots(t) <= 5 && b.x0 > zx0 + (zx1 - zx0) * 0.65 && b.chasse < chasse * 0.93
      if (b.lignes.length === 1 && ((petit && (loin || bordPhoto)) || caleDroite) && nbMots(t) <= 12)
        retirer(b, m.cote === 'haut' ? 'en-tête' : 'pied de page')
    }
  }
  // e) sur la même rangée qu'un numéro de page ou un en-tête retiré (en haut ou en bas) : titre
  //    courant du livre, autre moitié de l'en-tête (« Charles Perrault ……… Contes »)
  for (const n of liste.filter((b) => ['numéro de page', 'en-tête', 'pied de page'].includes(b.retire))) {
    for (const b of restants()) {
      if (b.lignes.length > 1 || b.chasse > chasse * 1.2) continue
      const recouvre = Math.min(b.y1, n.y1) - Math.max(b.y0, n.y0)
      if (recouvre > Math.min(b.y1 - b.y0, n.y1 - n.y0) * 0.4 && enMarge(b)) retirer(b, 'en-tête ou pied de page (avec le n° de page)')
    }
  }
  return { retires, corps, chasse }
}

// ---------- 6. Texte de chaque bloc ----------
const PUCES = '•●▪◦■□➢►▶✓✔·'
const FAUSSE_PUCE = /^\s*(?:(?:[eoc©®°·*]|«|»)\s+|。\s*)(?=\p{L})/u
const RE_PUCE = new RegExp(`^\\s*[${PUCES}]\\s*`, 'u')
const RE_NUMERO = /^\s*(?:\d{1,2}[.)]|[a-z]\))\s+/
const RE_TIRET = /^\s*[-–—]\s*(?=\S)/

function nettoyer(t) {
  return (t || '')
    .replace(/[|¦~^`]+/g, ' ')
    .replace(/_{3,}/g, (u) => '_'.repeat(Math.min(u.length, 30)))
    .replace(/\.{4,}/g, (u) => '.'.repeat(Math.min(u.length, 50)))
    .replace(/…{2,}/g, (u) => '…'.repeat(Math.min(u.length, 16)))
    .replace(/(?<!_)_(?!_)/g, ' ')
    .replace(/(?<=[\p{L}\p{N}])\s*([—·])\s*(?=[\p{L}\p{N}])/gu, ' $1 ') // tiret long, point médian : espaces
    .replace(/\s+/g, ' ')
    .replace(/œe/g, 'œ') // « œeufs » (le moteur lit parfois œ puis e)
    // espace oubliée par le moteur : « forêt.Il », « MaîtreCorbeau »
    .replace(/(\p{Ll}{2})([.!?;:,])(\p{Lu}\p{Ll})/gu, '$1$2 $3')
    .replace(/(\p{Ll}{3})(\p{Lu}\p{Ll}{2})/gu, '$1 $2')
    .replace(/ ([,.])(?=\s|$)/g, '$1')
    .replace(/\s*([«])\s*/g, ' $1 ')
    .replace(/\s*([»])/g, ' $1')
    .replace(/^ /, '')
    .replace(/ $/, '')
    .replace(/(\p{L})\s*'\s*(?=\p{L})/gu, '$1’') // « l ' école » → « l’école »
    .replace(/(\p{L})'(?=\p{L})/gu, '$1’')
    // typographie française : espace (insécable) avant ! ? ; et dans les guillemets
    .replace(/([\p{L}\p{N}»)])\s*([!?;])/gu, '$1\u00A0$2')
    .replace(/«\s*/g, '«\u00A0')
    .replace(/\s*»/g, '\u00A0»')
    .trim()
}

/** Est-ce une coupure de mot en fin de ligne (« mon- / tagne ») ? dico : Set de mots (facultatif) */
function coupeDeMot(fin, debut, dico) {
  const a = /(\p{L}+)[-‐‑­]$/u.exec(fin)
  const b = /^(\p{Ll}[\p{L}]*)/u.exec(debut)
  if (!a || !b) return null
  const colle = (a[1] + b[1]).toLowerCase()
  const lie = `${a[1]}-${b[1]}`.toLowerCase()
  if (dico) {
    if (dico.has(colle)) return 'coller'
    if (dico.has(lie)) return 'trait'
    // « sous- / officier » : le mot collé n'existe pas, la 2e partie est un mot → mot composé
    if (dico.has(b[1].toLowerCase()) && b[1].length >= 3) return 'trait'
  }
  // sans dictionnaire : coupure typographique, sauf mots composés courants
  if (/^(?:grand|même|ci|là|t|il|elle|on|ils|elles|je|tu|nous|vous|moi|toi|lui|leur|les|le|la|en|y|dire|être)$/.test(b[1])) return 'trait'
  return 'coller'
}

// titre : police nettement plus grande que le texte courant, peu de lignes, peu de mots
function estTitre(b, chasse) {
  if (b.cellule) return false
  const t = b.lignes.map((l) => l.texte).join(' ')
  // une ligne à compléter n'est jamais un titre, ni une liste (« - je », « • Paul lit… »)
  if (A_COMPLETER.test(t)) return false
  if (b.lignes.every((l) => /^\s*(?:[•●▪◦■□➢►▶✓✔·*。]|[-–—]\s*\p{L}|[a-z]\))/u.test(l.texte))) return false
  // « Prénom : », « Date : » (à compléter) ; ou une consigne suivie d'une autre phrase : pas un titre
  if (/:\s*$/.test(t.trim()) || b.lignes.slice(0, -1).some((l) => /[.!?:;…]\s*$/.test(l.texte.trim()))) return false
  if (b.titreCourt) return nbMots(t) <= 10 && nbLettres(t) >= 2
  // paragraphe justifié (au moins deux lignes de même largeur, bord à bord) : pas un titre
  const pleines = b.lignes.filter((l) => Math.abs(l.x0 - b.x0) < l.h * 0.6 && Math.abs(l.x1 - b.x1) < l.h * 0.6).length
  if (b.lignes.length >= 2 && pleines >= 2 && nbMots(t) >= 6) return false
  // (une ligne justifiée de quelques mots a ses espaces étirées : sa chasse paraît grande, mais
  //  ses lettres ne sont pas plus hautes que celles du texte)
  if (b.lignes.length >= 2 && b.hRel && b.hRel < 1.05 && b.chasse < chasse * 1.5) return false
  return !!chasse && b.chasse > chasse * 1.15 && b.lignes.length <= 3 && nbMots(t) <= 16 && nbLettres(t) >= 2
}

function typeDeLigne(t) {
  if (RE_PUCE.test(t) || RE_NUMERO.test(t)) return 'liste'
  if (RE_TIRET.test(t)) return 'tiret'
  return 'texte'
}

function texteDuBloc(b, chasse, cMax, dico) {
  const lignes = b.lignes.map((l) => ({ ...l, brut: l.texte, texte: nettoyer(l.texte) })).filter((l) => /[\p{L}\p{N}_☐]/u.test(l.texte) || A_COMPLETER.test(l.texte))
  if (!lignes.length) return null
  // puces mal lues (« e », « © »…) au début de lignes voisines
  const fausses = lignes.map((l) => FAUSSE_PUCE.test(l.texte) && !/^\s*[eoc]\s+\p{Ll}/u.test(l.texte))
  lignes.forEach((l, i) => {
    const voisin = fausses[i - 1] || fausses[i + 1] || lignes.length === 1
    if (fausses[i] && (voisin || /^[©®°·*。]/.test(l.texte.trim()))) l.texte = l.texte.replace(FAUSSE_PUCE, '• ')
    l.texte = l.texte.replace(new RegExp(`^\\s*[${PUCES}]\\s*`, 'u'), '• ')
  })
  // liste à tirets, dialogue : « -je » (espace avalée par le moteur) → « - je »
  lignes.forEach((l) => (l.texte = l.texte.replace(/^\s*([-–—])(?=\p{L})/u, '$1 ')))
  // puce perdue par le moteur au milieu d'une liste : la ligne commence là où commence le texte
  // après la puce des lignes voisines
  const avecPuce = lignes.filter((l) => /^• /.test(l.texte))
  if (avecPuce.length >= 2) {
    const xPuce = mediane(avecPuce.map((l) => l.x0))
    for (const l of lignes)
      if (!/^• /.test(l.texte) && !RE_NUMERO.test(l.texte)) {
        // texte décalé vers la droite (puce non vue), ou boîte de la puce lue comme une espace
        const decale = l.x0 > xPuce + l.h * 0.4 && l.x0 < xPuce + l.h * 2.2
        const puceBlanche = /^\s/.test(l.brut) && Math.abs(l.x0 - xPuce) < l.h * 0.6
        if (decale || puceBlanche) l.texte = '• ' + l.texte
      }
  }
  // numéro de ligne de la marge collé au début d'une ligne (« 10 rencontra… ») : la ligne
  // dépasse alors à gauche du bloc → le numéro est retiré
  const bordG = mediane(lignes.map((l) => l.x0))
  for (const l of lignes) {
    const m = /^(\d{1,3})\s+(?=\p{L})/u.exec(l.texte)
    if (m && lignes.length >= 3 && l.x0 < bordG - l.h * 0.7) {
      l.texte = l.texte.slice(m[0].length)
      l.x0 += Math.min(l.x1 - l.x0, (m[0].length + 1) * l.chasse)
    }
  }
  const x0 = Math.min(...lignes.map((l) => l.x0))
  const x1 = Math.max(...lignes.map((l) => l.x1))
  const largeur = x1 - x0
  // titre : lettres nettement plus grandes que le texte courant, peu de lignes
  const tout = lignes.map((l) => l.texte).join(' ')
  const titre = estTitre(b, chasse) && !/[.,;]$/.test(tout.trim())
  const niveau = titre ? ((b.titreCourt ? cMax : cMax && b.chasse < cMax * 0.86) ? 2 : 1) : 0
  // titre en petites capitales : quelques lettres lues en minuscules (« RENaRD ») → tout en capitales
  if (titre) {
    for (const l of lignes) {
      const lettres = l.texte.match(/\p{L}/gu) || []
      const maj = lettres.filter((c) => c === c.toUpperCase() && c !== c.toLowerCase()).length
      if (lettres.length >= 4 && maj / lettres.length >= 0.75) l.texte = l.texte.toUpperCase()
    }
  }
  // une ligne qui commence plus à droite que le bord du bloc (alinéa), après une ligne
  // terminée par un point, commence un nouveau paragraphe
  const sortie = []
  const gardees = [] // lignes de la feuille gardées (une ligne vidée par un mot recollé disparaît)
  lignes.forEach((l, i) => {
    let t = l.texte
    if (i === 0) {
      sortie.push(t)
      gardees.push(l)
      return
    }
    const prec = lignes[i - 1]
    const type = typeDeLigne(t)
    const alinea = l.x0 - x0 > l.h * 0.9 && /[.!?…»:]$/.test(prec.texte)
    const courte = prec.x1 - x0 < largeur * 0.75 && /[.!?…»:]$/.test(prec.texte) && lignes.length > 2
    const nouvelle = type !== 'texte' || alinea || (courte && !titre)
    // mot coupé en fin de ligne : il est recollé sur la première ligne (la voix le lit en entier)
    const coupe = coupeDeMot(sortie[sortie.length - 1], t, dico)
    if (coupe) {
      const m = /^(\p{L}+)([^\s]*)\s*/u.exec(t)
      const reste = t.slice(m[0].length)
      sortie[sortie.length - 1] = sortie[sortie.length - 1].replace(/[-‐‑­]$/, coupe === 'trait' ? '-' : '') + m[1] + m[2]
      t = reste
      if (!t) return
    }
    sortie.push((nouvelle ? '\n' : LIGNE_PAPIER) + t)
    gardees.push(l)
  })
  let texte = sortie.join('')
  if (titre) texte = '#'.repeat(niveau) + ' ' + texte.replace(/\n/g, LIGNE_PAPIER)
  return { texte, titre, lignes: gardees }
}

/**
 * Analyse le résultat de PaddleOCR.
 * ocr : { largeur, hauteur, lignes: [{ texte, score, poly }] }
 * options.dico : Set de mots français (pour décider « mon-tagne » → « montagne »)
 * Renvoie { texte, page: { blocs: [...] } | null, retires: [...], douteux: [...], theta }
 */
export function analyserPage(ocr, { dico = null } = {}) {
  const { largeur, hauteur } = ocr
  const { lignes: geo, theta } = geometrie(ocr.lignes.filter((l) => l.texte && l.texte.trim()), largeur, hauteur)
  if (!geo.length) return { texte: '', page: null, retires: [], douteux: [], theta }
  const lignes = calibrerChasse(recoller(geo))
  const liste = blocs(lignes)
  const { retires, corps, chasse } = retirerParasites(liste, { largeur, hauteur })
  const gardes = liste.filter((b) => !b.retire)
  for (const b of gardes) b.hRel = b.h / corps
  // titre court seul sur sa ligne (« Expérience » en tête d'un encadré) : lettres plus hautes
  for (const b of gardes)
    if (b.lignes.length === 1 && !estTitre(b, chasse) && !A_COMPLETER.test(b.lignes[0].texte) && b.lignes[0].n < 40 && b.h >= corps * 1.12 && !/[.,;:!?…»]$/.test(b.lignes[0].texte.trim())) b.titreCourt = true
  const ordre = lireTableaux(ordreDeLecture(gardes, corps), corps)
  const cMax = Math.max(0, ...ordre.filter((b) => !b.titreCourt && estTitre(b, chasse)).map((b) => b.chasse))

  const morceaux = []
  const geoBlocs = []
  for (const b of ordre) {
    const r = texteDuBloc(b, chasse, cMax, dico)
    if (!r) continue
    morceaux.push(r.texte)
    geoBlocs.push({ b, lignes: r.lignes, titre: r.titre })
  }
  // Géométrie (pour « Comme la feuille ») : en fractions de la largeur de la zone de texte
  const X0 = Math.min(...geoBlocs.map((g) => g.b.x0))
  const X1 = Math.max(...geoBlocs.map((g) => g.b.x1))
  const Y0 = Math.min(...geoBlocs.map((g) => g.b.y0))
  const L = X1 - X0 || 1
  const arrondi = (v) => Math.round(v * 10000) / 10000
  const page = {
    v: 1,
    largeur: 1,
    hauteur: arrondi((Math.max(...geoBlocs.map((g) => g.b.y1)) - Y0) / L),
    corps: arrondi(corps / L),
    blocs: geoBlocs.map(({ b, lignes: ls, titre }) => ({
      x: arrondi((b.x0 - X0) / L),
      y: arrondi((b.y0 - Y0) / L),
      l: arrondi((b.x1 - b.x0) / L),
      h: arrondi((b.y1 - b.y0) / L),
      hl: arrondi(b.h / L), // hauteur des lignes
      // taille de la police par rapport au texte courant (1 = normal) ; pour un titre court, la
      // chasse (peu de lettres) est peu sûre : la hauteur des lettres compte aussi
      t: arrondi(titre ? Math.max(b.chasse / chasse, (b.h / corps) * 1.08) : b.chasse / chasse),
      // début de ligne : un petit décalage (photo de travers, bord de page courbé) est remis au bord
      // du bloc ; un vrai retrait (alinéa, vers décalé) est gardé
      lignes: ls.map((l) => ({ x: l.x0 - b.x0 < b.h * 0.6 ? 0 : arrondi((l.x0 - b.x0) / L), l: arrondi((l.x1 - l.x0) / L) })),
      // alignement : centré (titre, poème) ou à droite (date, auteur) — sinon à gauche
      ...alignement(b, ls, X0, X1),
    })),
  }
  // mots incertains : lignes lues avec peu d'assurance
  const douteux = new Set()
  for (const { lignes: ls } of geoBlocs)
    for (const l of ls)
      if (l.incertains) for (const m of l.incertains) douteux.add(m) // lettre par lettre (corrigerLecture.js)
      else if (l.score < 0.8) for (const m of l.texte.match(/[\p{L}]{2,}/gu) || []) if (!dico || !dico.has(m.toLowerCase())) douteux.add(m)
  return { texte: morceaux.join('\n\n'), page, retires, douteux: [...douteux].slice(0, 60), theta }
}
