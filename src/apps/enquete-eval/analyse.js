import { BLOCS_INDICE, COMPOSITES, INDICES, avecScience, codeReponse, controleReussi, nomIndice, compteDansIndice, niveauDeClasse, noteSur100, texteReponse } from './questionnaire.js'
import { MIN_POUR_CORRELATION, SEUILS } from './reglages.js'

// =============================================================
//  ENQUÊTE ÉVAL : calculs (aucune dépendance, testable seul).
//  Une « réponse » = { nom, prenom, classe, passation, date, reponses: {idQuestion: valeur}, questionnaire: [...] }
// =============================================================

const moyenne = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
export const arrondi = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x) ? null : Math.round(x * 10 ** d) / 10 ** d)

// Questions utiles pour une réponse : celles qu'elle a enregistrées (elle se décrit elle-même),
// sinon celles du questionnaire actuel.
export function questionsDe(reponse, questionsActuelles) {
  return Array.isArray(reponse.questionnaire) && reponse.questionnaire.length ? reponse.questionnaire : questionsActuelles
}

// Questions à montrer dans les résultats : celles affichées aujourd'hui + toute question qui a reçu une réponse
export function questionsUtiles(lignes, questionsActuelles) {
  const aDesReponses = (q) => lignes.some((l) => { const v = l.reponses?.[q.id]; return v !== undefined && v !== null && v !== '' })
  return questionsConnues(lignes, questionsActuelles).filter((q) => (q.actif !== false && !q.supprimee) || aDesReponses(q))
}

// Toutes les questions rencontrées : celles d'aujourd'hui d'abord, puis les anciennes (supprimées depuis).
export function questionsConnues(reponses, questionsActuelles) {
  const vues = new Map(questionsActuelles.map((q) => [q.id, avecScience(q)]))
  for (const r of reponses) {
    for (const q of r.questionnaire || []) if (!vues.has(q.id)) vues.set(q.id, avecScience({ ...q, supprimee: true }))
  }
  return [...vues.values()]
}

// Indices de 0 à 100 : un par bloc (moyenne des notes de ses questions ; il faut au moins la moitié
// des réponses) + les indices composés « stress » et « pression » (moyenne de toutes les questions de leurs blocs).
export function indices(reponse, questionsActuelles) {
  // Les questions masquées aux élèves ne comptent pas (sinon elles « manquent » toujours)
  const qs = questionsDe(reponse, questionsActuelles).filter((q) => q.actif !== false)
  const notesDe = (blocs) => qs
    .filter((q) => blocs.includes(q.bloc) && compteDansIndice(q))
    .map((q) => noteSur100(q, reponse.reponses?.[q.id]))
  const calcul = (blocs) => {
    const toutes = notesDe(blocs)
    const notes = toutes.filter((n) => n !== null)
    return toutes.length && notes.length >= toutes.length / 2 ? moyenne(notes) : null
  }
  const res = {}
  for (const bloc of BLOCS_INDICE) res[bloc] = calcul([bloc])
  for (const [cle, c] of Object.entries(COMPOSITES)) res[cle] = calcul(c.blocs)
  return res
}

// ---------- Profils (règles simples et visibles, à discuter) ----------
export const PROFILS = {
  serein_prepare: {
    nom: 'Serein·e et préparé·e', couleur: '#2a9d8f',
    piste: 'Rien à corriger : ces élèves peuvent servir d’exemples de méthodes (que font-ils pour étudier ?).',
  },
  serein_sans_effort: {
    nom: 'Serein·e sans étudier', couleur: '#3b82c4',
    piste: 'À l’aise pour l’instant. À surveiller si la difficulté augmente : sans méthode, la marche peut être haute en secondaire.',
  },
  stresse_prepare: {
    nom: 'Stressé·e malgré la préparation', couleur: '#e9a23b',
    piste: 'Stress souvent lié à la pression (parents, soi-même) plutôt qu’au manque de travail : relaxation, droit à l’erreur, communication aux parents.',
  },
  stresse_peu_prepare: {
    nom: 'Stressé·e et peu préparé·e', couleur: '#e4572e',
    piste: 'Cercle « je stresse → j’évite d’étudier → je stresse encore plus » : apprendre à planifier et à étudier par petites étapes, repères concrets avant l’évaluation.',
  },
  entre_deux: {
    nom: 'Entre-deux', couleur: '#8a8f98',
    piste: 'Profil intermédiaire : regarder les réponses une par une.',
  },
}

export function profilDe(ind) {
  const { stress, preparation } = ind
  if (stress === null || preparation === null) return null
  const stresse = stress >= SEUILS.stressEleve
  const serein = stress <= SEUILS.stressFaible
  const prepare = preparation >= SEUILS.prepaHaute
  const peu = preparation <= SEUILS.prepaBasse
  if (serein && prepare) return 'serein_prepare'
  if (serein && peu) return 'serein_sans_effort'
  if (stresse && prepare) return 'stresse_prepare'
  if (stresse && peu) return 'stresse_peu_prepare'
  return 'entre_deux'
}

// ---------- Qualité des données (Meade & Craig, 2012) ----------
// • taux : part des questions affichées qui ont reçu une réponse
// • lignesDroites : même réponse à toutes les échelles (≥ 10 réponses) → réponses peut-être données sans lire
// • attention : item de contrôle réussi (true / false / null si absent)
export function qualiteDe(reponse, questionsActuelles) {
  const qs = questionsDe(reponse, questionsActuelles).filter((q) => q.actif !== false && q.type !== 'texte')
  const val = (q) => reponse.reponses?.[q.id]
  const repondu = qs.filter((q) => { const v = val(q); return v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length) })
  const echelles = qs.filter((q) => q.type === 'echelle' && q.controle === undefined).map(val).filter((v) => v !== undefined && v !== null && v !== '')
  const qc = qs.find((q) => q.controle !== undefined)
  const attention = qc ? controleReussi(qc, val(qc)) : null
  const lignesDroites = echelles.length >= 10 && new Set(echelles.map(Number)).size === 1
  return {
    taux: qs.length ? repondu.length / qs.length : null,
    lignesDroites,
    attention,
    douteuse: lignesDroites || attention === false,
  }
}

// Une ligne enrichie par élève : indices + profil + niveau + qualité
export function enrichir(reponses, questionsActuelles) {
  return reponses.map((r) => {
    const ind = indices(r, questionsActuelles)
    return {
      ...r,
      niveau: niveauDeClasse(r.classe),
      ind,
      profil: profilDe(ind),
      pressionForte: ind.pression !== null && ind.pression >= SEUILS.pressionHaute,
      qualite: qualiteDe(r, questionsActuelles),
    }
  })
}

// ---------- Fiabilité : α de Cronbach (Cronbach, 1951) ----------
// Calculé sur les élèves ayant répondu à tous les items de l'indice (suppression listwise).
// α = k/(k-1) · (1 − Σ variances des items / variance du total). Repères (Taber, 2018) :
// ≥ 0,80 bon ; ≥ 0,70 acceptable ; ≥ 0,60 limite (tolérable pour 2-3 items) ; < 0,60 faible.
const variance = (xs) => {
  const m = moyenne(xs)
  return xs.length > 1 ? xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1) : 0
}
export function alphaCronbach(lignes, questions, blocs) {
  const items = questions.filter((q) => blocs.includes(q.bloc) && compteDansIndice(q) && !q.supprimee && q.actif !== false)
  const k = items.length
  if (k < 2) return { alpha: null, k, n: 0, items }
  const completes = lignes
    .map((l) => items.map((q) => noteSur100(q, l.reponses?.[q.id])))
    .filter((v) => v.every((x) => x !== null))
  const n = completes.length
  if (n < MIN_POUR_CORRELATION) return { alpha: null, k, n, items }
  const sommeVar = items.reduce((a, _, j) => a + variance(completes.map((v) => v[j])), 0)
  const varTotal = variance(completes.map((v) => v.reduce((a, b) => a + b, 0)))
  const alpha = varTotal === 0 ? null : (k / (k - 1)) * (1 - sommeVar / varTotal)
  return { alpha, k, n, items }
}

export function lectureAlpha(a) {
  if (a === null || a === undefined) return 'non calculable'
  return a >= 0.8 ? 'bon' : a >= 0.7 ? 'acceptable' : a >= 0.6 ? 'limite' : 'faible'
}

// α de chaque indice (blocs et composites)
export function fiabilites(lignes, questions) {
  return INDICES.map((cle) => ({ cle, ...alphaCronbach(lignes, questions, COMPOSITES[cle]?.blocs || [cle]) }))
}

// Résumé de la qualité de l'échantillon
export function resumeQualite(lignes) {
  const n = lignes.length
  const taux = lignes.map((l) => l.qualite?.taux).filter((x) => x !== null && x !== undefined)
  return {
    n,
    tauxMoyen: taux.length ? moyenne(taux) : null,
    attentionRatee: lignes.filter((l) => l.qualite?.attention === false),
    lignesDroites: lignes.filter((l) => l.qualite?.lignesDroites),
    douteuses: lignes.filter((l) => l.qualite?.douteuse),
  }
}

// ---------- Statistiques ----------
function rangs(xs) {
  const idx = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0])
  const r = new Array(xs.length)
  for (let i = 0; i < idx.length; ) {
    let j = i
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j += 1
    const rang = (i + j) / 2 + 1
    for (let k = i; k <= j; k += 1) r[idx[k][1]] = rang
    i = j + 1
  }
  return r
}

function pearson(x, y) {
  const mx = moyenne(x), my = moyenne(y)
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < x.length; i += 1) {
    sxy += (x[i] - mx) * (y[i] - my)
    sxx += (x[i] - mx) ** 2
    syy += (y[i] - my) ** 2
  }
  return sxx === 0 || syy === 0 ? null : sxy / Math.sqrt(sxx * syy)
}

function erfc(x) {
  // Approximation d'Abramowitz-Stegun (précision ~1e-7)
  const z = Math.abs(x)
  const t = 1 / (1 + 0.5 * z)
  const r = t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))))
  return x >= 0 ? r : 2 - r
}

// Corrélation de Spearman (rangs) entre deux séries, avec p approchée (transformation de Fisher).
// Renvoie null si moins de MIN_POUR_CORRELATION paires complètes ou si une série ne varie pas.
export function spearman(a, b) {
  const x = [], y = []
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== null && a[i] !== undefined && b[i] !== null && b[i] !== undefined) { x.push(a[i]); y.push(b[i]) }
  }
  const n = x.length
  if (n < MIN_POUR_CORRELATION) return null
  const rho = pearson(rangs(x), rangs(y))
  if (rho === null) return null
  const borne = Math.min(Math.abs(rho), 0.9999)
  const z = Math.atanh(borne) * Math.sqrt((n - 3) / 1.06)
  return { rho, n, p: erfc(z / Math.SQRT2) }
}

export function forceMots(rho) {
  const a = Math.abs(rho)
  const f = a < 0.1 ? 'aucun lien' : a < 0.3 ? 'lien faible' : a < 0.5 ? 'lien moyen' : 'lien fort'
  return f
}

// ---------- Variables pour croiser ----------
// Chaque variable = { cle, nom, bloc, valeurs: [number|null par élève] }
export function variables(lignes, questions) {
  const vars = []
  for (const cle of INDICES) {
    vars.push({ cle: `indice:${cle}`, nom: `Indice « ${nomIndice(cle)} »`, bloc: cle, indice: true, valeurs: lignes.map((l) => l.ind[cle]) })
  }
  for (const q of questions) {
    if (!(q.type === 'echelle' || q.type === 'curseur' || (q.type === 'choix' && q.ordonne))) continue
    if (q.controle !== undefined) continue
    vars.push({
      cle: `q:${q.id}`, nom: q.texte, bloc: q.bloc, question: q,
      valeurs: lignes.map((l) => noteSur100(q, l.reponses?.[q.id])),
    })
  }
  return vars
}

// Corrélations de toutes les variables avec l'indice de stress, triées par force
export function correlationsAvecStress(lignes, questions) {
  const vars = variables(lignes, questions)
  const stress = vars.find((v) => v.cle === 'indice:stress')
  if (!stress) return []
  return vars
    // on retire le stress lui-même, ses 3 volets et leurs questions : ils « expliquent » trivialement l'indice
    .filter((v) => v !== stress && !COMPOSITES.stress.blocs.includes(v.bloc) && v.bloc !== 'stress')
    .map((v) => ({ variable: v, res: spearman(v.valeurs, stress.valeurs) }))
    .filter((c) => c.res)
    .sort((a, b) => Math.abs(b.res.rho) - Math.abs(a.res.rho))
}

export function matriceIndices(lignes) {
  const cles = INDICES
  return cles.map((a) => cles.map((b) => (a === b ? { rho: 1, n: lignes.filter((l) => l.ind[a] !== null).length, p: 0 } : spearman(lignes.map((l) => l.ind[a]), lignes.map((l) => l.ind[b])))))
}

// Phrases d'hypothèses (prudentes) à partir des corrélations avec le stress
export function hypotheses(correlations, { seuil = 0.25, max = 8 } = {}) {
  return correlations
    .filter((c) => Math.abs(c.res.rho) >= seuil && c.res.p < 0.05)
    .slice(0, max)
    .map((c) => {
      const plus = c.res.rho > 0
      const nom = c.variable.indice ? c.variable.nom.replace(/^Indice/, 'l’indice') : `« ${c.variable.nom.replace(/\s*\(.*?\)\s*$/, '')} »`
      return {
        texte: `Plus ${nom} est élevé, ${plus ? 'plus' : 'moins'} le stress est élevé.`,
        rho: c.res.rho, n: c.res.n, p: c.res.p, force: forceMots(c.res.rho),
      }
    })
}

// Moyenne d'un indice (stress, pression_parents…) par réponse à une question à choix (comparaison de groupes)
export function indiceParChoix(lignes, q, cle = 'stress') {
  const groupes = new Map()
  for (const l of lignes) {
    const v = l.reponses?.[q.id]
    const x = l.ind[cle]
    if (v === undefined || v === null || v === '' || x === null || x === undefined) continue
    for (const choix of Array.isArray(v) ? v : [v]) {
      if (!groupes.has(choix)) groupes.set(choix, [])
      groupes.get(choix).push(x)
    }
  }
  const ordre = q.options || []
  return [...groupes.entries()]
    .map(([choix, xs]) => ({ choix, n: xs.length, moyenne: moyenne(xs), mediane: [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)], valeurs: xs }))
    .sort((a, b) => ordre.indexOf(a.choix) - ordre.indexOf(b.choix))
}
export const stressParChoix = (lignes, q) => indiceParChoix(lignes, q, 'stress')

// Fonction gamma incomplète régularisée supérieure Q(a, x) (Numerical Recipes) → p du khi²
function lnGamma(z) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5]
  let x = z, y = z, t = x + 5.5
  t -= (x + 0.5) * Math.log(t)
  let ser = 1.000000000190015
  for (const ci of c) ser += ci / ++y
  return -t + Math.log((2.5066282746310005 * ser) / x)
}
function gammaQ(a, x) {
  if (x <= 0) return 1
  if (x < a + 1) {
    let sum = 1 / a, del = sum, ap = a
    for (let i = 0; i < 200; i += 1) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-12) break }
    return 1 - sum * Math.exp(-x + a * Math.log(x) - lnGamma(a))
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d
  for (let i = 1; i < 200; i += 1) {
    const an = -i * (i - a)
    b += 2
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300
    d = 1 / d
    const del = d * c
    h *= del
    if (Math.abs(del - 1) < 1e-12) break
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h
}
export const pKhiDeux = (x, ddl) => gammaQ(ddl / 2, x / 2)

// Test de Kruskal-Wallis (comparaison de k groupes indépendants sur des rangs, avec correction des ex aequo)
// + taille d'effet ε² = H / (N − 1) (Tomczak & Tomczak, 2014 : ≈ 0,01 petit, 0,08 moyen, 0,26 grand).
// groupes = [[valeurs], …] ; on ignore les groupes de moins de 2 élèves.
export function kruskalWallis(groupes, { nMin = 2 } = {}) {
  const gs = groupes.filter((g) => g.length >= nMin)
  const N = gs.reduce((a, g) => a + g.length, 0)
  if (gs.length < 2 || N < MIN_POUR_CORRELATION) return null
  const tous = gs.flatMap((g, i) => g.map((x) => [x, i]))
  const r = rangs(tous.map((t) => t[0]))
  const sommes = new Array(gs.length).fill(0)
  tous.forEach((t, j) => { sommes[t[1]] += r[j] })
  let H = (12 / (N * (N + 1))) * sommes.reduce((a, R, i) => a + (R * R) / gs[i].length, 0) - 3 * (N + 1)
  const compte = new Map()
  tous.forEach((t) => compte.set(t[0], (compte.get(t[0]) || 0) + 1))
  const ties = [...compte.values()].reduce((a, t) => a + t ** 3 - t, 0)
  const C = 1 - ties / (N ** 3 - N)
  if (C <= 0) return null
  H /= C
  const ddl = gs.length - 1
  const eps2 = H / (N - 1)
  return { H, ddl, p: pKhiDeux(H, ddl), N, k: gs.length, eps2, effet: eps2 < 0.01 ? 'négligeable' : eps2 < 0.08 ? 'petit' : eps2 < 0.26 ? 'moyen' : 'grand' }
}

// Comparaison du stress selon une propriété de l'élève (niveau, classe, profil…)
export function stressParGroupe(lignes, cle) {
  const g = new Map()
  for (const l of lignes) {
    const k = l[cle]
    if (!k || l.ind.stress === null) continue
    if (!g.has(k)) g.set(k, [])
    g.get(k).push(l.ind.stress)
  }
  return [...g.entries()].map(([groupe, xs]) => ({ groupe, n: xs.length, moyenne: moyenne(xs) })).sort((a, b) => String(a.groupe).localeCompare(String(b.groupe)))
}

// Répartition des réponses à une question : [{ libelle, n, pct }]
export function repartition(lignes, q) {
  const compte = new Map()
  let total = 0
  const ajoute = (cle) => { compte.set(cle, (compte.get(cle) || 0) + 1) }
  for (const l of lignes) {
    const v = l.reponses?.[q.id]
    if (v === undefined || v === null || v === '') continue
    total += 1
    if (q.type === 'multi') (Array.isArray(v) ? v : []).forEach(ajoute)
    else if (q.type === 'curseur') ajoute(Number(v))
    else ajoute(q.type === 'echelle' ? Number(v) : v)
  }
  let cles
  if (q.type === 'echelle') cles = [1, 2, 3, 4, 5]
  else if (q.type === 'curseur') cles = Array.from({ length: 11 }, (_, i) => i)
  else cles = q.options || []
  return {
    total,
    parts: cles.map((cle) => ({
      cle,
      libelle: q.type === 'echelle' ? texteReponse(q, cle) : String(cle),
      n: compte.get(cle) || 0,
      pct: total ? ((compte.get(cle) || 0) / total) * 100 : 0,
    })),
  }
}

export function resumeParBloc(lignes) {
  return INDICES.map((bloc) => {
    const xs = lignes.map((l) => l.ind[bloc]).filter((x) => x !== null)
    return { bloc, n: xs.length, moyenne: moyenne(xs), mediane: xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : null }
  })
}

export { codeReponse }
